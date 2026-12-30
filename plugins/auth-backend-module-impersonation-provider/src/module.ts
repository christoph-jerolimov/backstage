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
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { authProvidersExtensionPoint } from '@backstage/plugin-auth-node';
import { impersonationPermissions } from '@backstage/plugin-impersonation-common';
import { createImpersonationProviderFactory } from './provider';

/** @public */
export const authModuleImpersonationProvider = createBackendModule({
  pluginId: 'auth',
  moduleId: 'impersonation-provider',
  register(reg) {
    reg.registerInit({
      deps: {
        providers: authProvidersExtensionPoint,
        config: coreServices.rootConfig,
        httpAuth: coreServices.httpAuth,
        permissions: coreServices.permissions,
        permissionsRegistry: coreServices.permissionsRegistry,
        auditor: coreServices.auditor,
      },
      async init({
        providers,
        config,
        httpAuth,
        permissions,
        permissionsRegistry,
        auditor,
      }) {
        permissionsRegistry.addPermissions(impersonationPermissions);

        providers.registerProvider({
          providerId: 'impersonation',
          factory: createImpersonationProviderFactory({
            httpAuth,
            permissions,
            auditor,
            // Without the permission framework every permission check is
            // allowed, which would let any user impersonate any other user.
            permissionsEnabled:
              config.getOptionalBoolean('permission.enabled') ?? false,
          }),
        });
      },
    });
  },
});
