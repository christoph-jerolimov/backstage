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

import { createApiRef, IdentityApi } from '@backstage/frontend-plugin-api';

/**
 * Describes an active impersonation.
 *
 * @public
 */
export type ImpersonationSession = {
  /** The entity ref of the user that the app is currently signed in as. */
  userEntityRef: string;
  /** The entity ref of the user that originally signed in. */
  actorUserEntityRef: string;
};

/**
 * Lets a signed in user switch to another user and back again.
 *
 * @remarks
 *
 * Switching user reloads the page, so the values returned from this API never
 * change during the lifetime of a page.
 *
 * @public
 */
export type ImpersonationApi = {
  /**
   * Whether the sign-in page has been set up for impersonation. Other methods
   * reject when this is `false`.
   */
  isAvailable(): boolean;

  /**
   * The active impersonation, or `undefined` if the user is signed in as
   * themselves.
   */
  getSession(): ImpersonationSession | undefined;

  /**
   * The reason a previously started impersonation could not be resumed when
   * the page loaded, if any.
   */
  getError(): Error | undefined;

  /**
   * Signs in as the given user and reloads the page. Rejects without reloading
   * if the current user is not allowed to impersonate the given user.
   */
  impersonate(userEntityRef: string): Promise<void>;

  /**
   * Switches back to the user that originally signed in and reloads the page.
   */
  stopImpersonating(): Promise<void>;

  /**
   * Wraps the identity of the signed in user with one that follows the active
   * impersonation. This is called by the sign-in page integration.
   */
  createIdentityApi(identityApi: IdentityApi): Promise<IdentityApi>;
};

/**
 * The API reference for the {@link ImpersonationApi}.
 *
 * @public
 */
export const impersonationApiRef = createApiRef<ImpersonationApi>().with({
  id: 'plugin.app.impersonation',
  pluginId: 'app',
});
