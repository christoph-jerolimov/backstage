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
  BackstageUserIdentity,
  DiscoveryApi,
  IdentityApi,
  ProfileInfo,
} from '@backstage/frontend-plugin-api';
import { ResponseError } from '@backstage/errors';
import { ImpersonationApi, ImpersonationSession } from './ImpersonationApi';

const STORAGE_KEY = '@backstage/plugin-app-module-impersonation:user';

// Tokens are refreshed when they have less than this long left to live
const TOKEN_EXPIRY_MARGIN_MS = 3 * 60 * 1000;

type ImpersonatedIdentity = {
  token: string;
  expiresAt?: number;
  identity: BackstageUserIdentity;
  profile: ProfileInfo;
};

/**
 * The default implementation of the {@link ImpersonationApi}.
 *
 * @remarks
 *
 * The user to impersonate is kept in session storage, which limits the
 * impersonation to the current browser tab. It is exchanged for a session
 * through the impersonation auth provider each time the page loads, using the
 * credentials of the user that originally signed in.
 *
 * @internal
 */
export class DefaultImpersonationApi implements ImpersonationApi {
  readonly #discoveryApi: DiscoveryApi;
  readonly #storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  readonly #reload: () => void;

  #actorIdentityApi?: IdentityApi;
  #actorUserEntityRef?: string;
  #impersonated?: ImpersonatedIdentity;
  #pendingRefresh?: Promise<ImpersonatedIdentity>;
  #error?: Error;

  constructor(options: {
    discoveryApi: DiscoveryApi;
    storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
    reload?: () => void;
  }) {
    this.#discoveryApi = options.discoveryApi;
    this.#storage = options.storage ?? window.sessionStorage;
    this.#reload = options.reload ?? (() => window.location.reload());
  }

  isAvailable(): boolean {
    return Boolean(this.#actorIdentityApi);
  }

  getSession(): ImpersonationSession | undefined {
    if (!this.#impersonated || !this.#actorUserEntityRef) {
      return undefined;
    }
    return {
      userEntityRef: this.#impersonated.identity.userEntityRef,
      actorUserEntityRef: this.#actorUserEntityRef,
    };
  }

  getError(): Error | undefined {
    return this.#error;
  }

  async impersonate(userEntityRef: string): Promise<void> {
    // Verifies that the switch is allowed before committing to it
    await this.#fetchImpersonatedIdentity(userEntityRef);
    this.#storage.setItem(STORAGE_KEY, userEntityRef);
    this.#reload();
  }

  async stopImpersonating(): Promise<void> {
    this.#storage.removeItem(STORAGE_KEY);
    this.#reload();
  }

  async createIdentityApi(identityApi: IdentityApi): Promise<IdentityApi> {
    this.#actorIdentityApi = identityApi;

    const userEntityRef = this.#storage.getItem(STORAGE_KEY);
    if (userEntityRef) {
      try {
        const actor = await identityApi.getBackstageIdentity();
        this.#actorUserEntityRef = actor.userEntityRef;
        this.#impersonated = await this.#fetchImpersonatedIdentity(
          userEntityRef,
        );
      } catch (error) {
        // Fall back to the original user, for example if the permission to
        // impersonate has been revoked or the user no longer exists.
        this.#storage.removeItem(STORAGE_KEY);
        this.#error = error instanceof Error ? error : new Error(String(error));
      }
    }

    if (!this.#impersonated) {
      return {
        getProfileInfo: () => identityApi.getProfileInfo(),
        getBackstageIdentity: () => identityApi.getBackstageIdentity(),
        getCredentials: () => identityApi.getCredentials(),
        signOut: options => identityApi.signOut(options),
      };
    }

    return {
      getProfileInfo: async () => this.#impersonated!.profile,
      getBackstageIdentity: async () => this.#impersonated!.identity,
      getCredentials: async () => {
        const { token } = await this.#getFreshImpersonatedIdentity();
        return { token };
      },
      signOut: async options => {
        this.#storage.removeItem(STORAGE_KEY);
        await identityApi.signOut(options);
      },
    };
  }

  async #getFreshImpersonatedIdentity(): Promise<ImpersonatedIdentity> {
    const current = this.#impersonated!;
    if (
      current.expiresAt === undefined ||
      current.expiresAt - Date.now() > TOKEN_EXPIRY_MARGIN_MS
    ) {
      return current;
    }

    if (!this.#pendingRefresh) {
      this.#pendingRefresh = this.#fetchImpersonatedIdentity(
        current.identity.userEntityRef,
      )
        .then(refreshed => {
          this.#impersonated = refreshed;
          return refreshed;
        })
        .finally(() => {
          this.#pendingRefresh = undefined;
        });
    }
    return this.#pendingRefresh;
  }

  async #fetchImpersonatedIdentity(
    userEntityRef: string,
  ): Promise<ImpersonatedIdentity> {
    if (!this.#actorIdentityApi) {
      throw new Error(
        'Impersonation is not available, the sign-in page has not been set up for it',
      );
    }

    // The request is made as the user that originally signed in, so it must
    // not go through the fetch API, which uses the identity of the app.
    const { token } = await this.#actorIdentityApi.getCredentials();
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
      identity: backstageIdentity.identity,
      profile: profile ?? {},
    };
  }
}
