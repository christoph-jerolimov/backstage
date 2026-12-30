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

import { createApiRef, ProfileInfo } from '@backstage/frontend-plugin-api';

/**
 * Describes an active impersonation.
 *
 * @public
 */
export type ImpersonationSession = {
  /** The entity ref of the user that is being impersonated. */
  userEntityRef: string;
  /** The profile of the user that is being impersonated. */
  profile: ProfileInfo;
  /** The entity ref of the user that signed in. */
  actorUserEntityRef: string;
};

/**
 * The impersonation status of the app.
 *
 * @public
 */
export type ImpersonationStatus = {
  /**
   * The active impersonation, or `undefined` if the app acts as the user that
   * signed in.
   */
  session?: ImpersonationSession;
  /**
   * The reason a previously started impersonation could not be resumed when
   * the page loaded, if any.
   */
  error?: Error;
};

/**
 * Lets the signed in user switch to another user and back again.
 *
 * @remarks
 *
 * Switching user reloads the page, so the status never changes during the
 * lifetime of a page.
 *
 * @public
 */
export type ImpersonationApi = {
  /**
   * Resolves to the impersonation status, once an impersonation that was
   * started before the page loaded has been resumed.
   */
  getStatus(): Promise<ImpersonationStatus>;

  /**
   * The credentials that requests to the backend should be made with. These
   * belong to the impersonated user while an impersonation is active, and to
   * the signed in user otherwise.
   */
  getCredentials(): Promise<{ token?: string }>;

  /**
   * Switches to the given user and reloads the page. Rejects without reloading
   * if the signed in user is not allowed to impersonate the given user.
   */
  impersonate(userEntityRef: string): Promise<void>;

  /**
   * Switches back to the signed in user and reloads the page.
   */
  stopImpersonating(): Promise<void>;

  /**
   * Ends the impersonation and signs the user out of the app.
   */
  signOut(): Promise<void>;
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
