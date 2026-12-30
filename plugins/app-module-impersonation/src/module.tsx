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
  ApiBlueprint,
  configApiRef,
  createFrontendModule,
  discoveryApiRef,
  fetchApiRef,
  IdentityApi,
  identityApiRef,
} from '@backstage/frontend-plugin-api';
import { createFetchApi, FetchMiddlewares } from '@backstage/core-app-api';
import { AppRootWrapperBlueprint } from '@backstage/plugin-app-react';
import {
  IdentityPermissionApi,
  permissionApiRef,
} from '@backstage/plugin-permission-react';
import {
  DefaultImpersonationApi,
  ImpersonationApi,
  impersonationApiRef,
} from './api';
import { ImpersonationRootWrapper } from './components/ImpersonationHeader';

/**
 * The identity of the signed in user, but with the credentials of the
 * impersonated user while an impersonation is active.
 */
function withImpersonatedCredentials(
  identityApi: IdentityApi,
  impersonationApi: ImpersonationApi,
): IdentityApi {
  return {
    getProfileInfo: () => identityApi.getProfileInfo(),
    getBackstageIdentity: () => identityApi.getBackstageIdentity(),
    getCredentials: () => impersonationApi.getCredentials(),
    signOut: options => identityApi.signOut(options),
  };
}

const impersonationApi = ApiBlueprint.make({
  name: 'impersonation',
  params: defineParams =>
    defineParams({
      api: impersonationApiRef,
      deps: { discoveryApi: discoveryApiRef, identityApi: identityApiRef },
      factory: ({ discoveryApi, identityApi }) =>
        new DefaultImpersonationApi({ discoveryApi, identityApi }),
    }),
});

// Replaces the fetch API of the app, so that requests to the backend are made
// as the impersonated user.
const impersonationFetchApi = ApiBlueprint.make({
  name: 'impersonation-fetch',
  params: defineParams =>
    defineParams({
      api: fetchApiRef,
      deps: {
        configApi: configApiRef,
        identityApi: identityApiRef,
        discoveryApi: discoveryApiRef,
        impersonation: impersonationApiRef,
      },
      factory: ({ configApi, identityApi, discoveryApi, impersonation }) =>
        createFetchApi({
          middleware: [
            FetchMiddlewares.resolvePluginProtocol({ discoveryApi }),
            FetchMiddlewares.injectIdentityAuth({
              identityApi: withImpersonatedCredentials(
                identityApi,
                impersonation,
              ),
              config: configApi,
            }),
          ],
        }),
    }),
});

// Replaces the permission API of the app, so that permissions are checked for
// the impersonated user.
const impersonationPermissionApi = ApiBlueprint.make({
  name: 'impersonation-permission',
  params: defineParams =>
    defineParams({
      api: permissionApiRef,
      deps: {
        config: configApiRef,
        discovery: discoveryApiRef,
        identityApi: identityApiRef,
        impersonation: impersonationApiRef,
      },
      factory: ({ config, discovery, identityApi, impersonation }) =>
        IdentityPermissionApi.create({
          config,
          discovery,
          identity: withImpersonatedCredentials(identityApi, impersonation),
        }),
    }),
});

const impersonationHeader = AppRootWrapperBlueprint.make({
  name: 'impersonation',
  params: {
    component: ImpersonationRootWrapper,
  },
});

/**
 * An app module that lets permitted users switch to another user.
 *
 * @public
 */
export const appModuleImpersonation = createFrontendModule({
  pluginId: 'app',
  extensions: [
    impersonationApi,
    impersonationFetchApi,
    impersonationPermissionApi,
    impersonationHeader,
  ],
});
