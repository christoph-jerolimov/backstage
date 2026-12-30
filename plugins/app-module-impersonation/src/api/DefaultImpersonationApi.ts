/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {
  DiscoveryApi,
  IdentityApi,
  ProfileInfo,
} from '@backstage/frontend-plugin-api';
import { ResponseError } from '@backstage/errors';
import { ImpersonationApi, ImpersonationStatus } from './ImpersonationApi';

const STORAGE_KEY = '@backstage/plugin-app-module-impersonation:user';

// Tokens are refreshed when they have less than this long left to live
const TOKEN_EXPIRY_MARGIN_MS = 3 * 60 * 1000;

type ImpersonatedUser = {
  token: string;
  expiresAt?: number;
  userEntityRef: string;
  profile: ProfileInfo;
};

type State = ImpersonationStatus & { impersonated?: ImpersonatedUser };

/**
 * The default implementation of the {@link ImpersonationApi}.
 *
 * @remarks
 *
 * The user to impersonate is kept in session storage, which limits the
 * impersonation to the current browser tab. It is exchanged for a token
 * through the impersonation auth provider, using the credentials of the user
 * that signed in.
 *
 * @internal
 */
export class DefaultImpersonationApi implements ImpersonationApi {
  readonly #discoveryApi: DiscoveryApi;
  readonly #identityApi: IdentityApi;
  readonly #storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  readonly #reload: () => void;

  #state?: Promise<State>;
  #pendingRefresh?: Promise<ImpersonatedUser>;

  constructor(options: {
    discoveryApi: DiscoveryApi;
    /** The identity of the user that signed in. */
    identityApi: IdentityApi;
    storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
    reload?: () => void;
  }) {
    this.#discoveryApi = options.discoveryApi;
    this.#identityApi = options.identityApi;
    this.#storage = options.storage ?? window.sessionStorage;
    this.#reload = options.reload ?? (() => window.location.reload());
  }

  async getStatus(): Promise<ImpersonationStatus> {
    const { session, error } = await this.#getState();
    return { session, error };
  }

  async getCredentials(): Promise<{ token?: string }> {
    const state = await this.#getState();
    if (!state.impersonated) {
      return this.#identityApi.getCredentials();
    }

    const current = state.impersonated;
    if (
      current.expiresAt === undefined ||
      current.expiresAt - Date.now() > TOKEN_EXPIRY_MARGIN_MS
    ) {
      return { token: current.token };
    }

    if (!this.#pendingRefresh) {
      this.#pendingRefresh = this.#fetchImpersonatedUser(current.userEntityRef)
        .then(refreshed => {
          state.impersonated = refreshed;
          return refreshed;
        })
        .finally(() => {
          this.#pendingRefresh = undefined;
        });
    }
    return { token: (await this.#pendingRefresh).token };
  }

  async impersonate(userEntityRef: string): Promise<void> {
    // Verifies that the switch is allowed before committing to it
    await this.#fetchImpersonatedUser(userEntityRef);
    this.#storage.setItem(STORAGE_KEY, userEntityRef);
    this.#reload();
  }

  async stopImpersonating(): Promise<void> {
    this.#storage.removeItem(STORAGE_KEY);
    this.#reload();
  }

  async signOut(): Promise<void> {
    this.#storage.removeItem(STORAGE_KEY);
    await this.#identityApi.signOut();
  }

  #getState(): Promise<State> {
    this.#state ??= this.#loadState();
    return this.#state;
  }

  async #loadState(): Promise<State> {
    const userEntityRef = this.#storage.getItem(STORAGE_KEY);
    if (!userEntityRef) {
      return {};
    }
    try {
      const actor = await this.#identityApi.getBackstageIdentity();
      const impersonated = await this.#fetchImpersonatedUser(userEntityRef);
      return {
        impersonated,
        session: {
          userEntityRef: impersonated.userEntityRef,
          profile: impersonated.profile,
          actorUserEntityRef: actor.userEntityRef,
        },
      };
    } catch (error) {
      // Fall back to the signed in user, for example if the permission to
      // impersonate has been revoked or the user no longer exists.
      this.#storage.removeItem(STORAGE_KEY);
      return {
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  async #fetchImpersonatedUser(
    userEntityRef: string,
  ): Promise<ImpersonatedUser> {
    // The request is made as the user that signed in, so it must not go
    // through the fetch API, which uses the credentials from this API.
    const { token } = await this.#identityApi.getCredentials();
    const baseUrl = await this.#discoveryApi.getBaseUrl('auth');
    const response = await fetch(`${baseUrl}/impersonation/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ userEntityRef }),
    });
    if (!response.ok) {
      throw await ResponseError.fromResponse(response);
    }

    const { profile, backstageIdentity } = await response.json();
    return {
      token: backstageIdentity.token,
      expiresAt:
        typeof backstageIdentity.expiresInSeconds === 'number'
          ? Date.now() + backstageIdentity.expiresInSeconds * 1000
          : undefined,
      userEntityRef: backstageIdentity.identity.userEntityRef,
      profile: profile ?? {},
    };
  }
}
