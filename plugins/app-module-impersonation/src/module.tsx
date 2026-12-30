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
  createFrontendModule,
  discoveryApiRef,
} from '@backstage/frontend-plugin-api';
import { AppRootWrapperBlueprint } from '@backstage/plugin-app-react';
import { DefaultImpersonationApi, impersonationApiRef } from './api';
import { ImpersonationRootWrapper } from './components/ImpersonationHeader';

const impersonationApi = ApiBlueprint.make({
  name: 'impersonation',
  params: defineParams =>
    defineParams({
      api: impersonationApiRef,
      deps: { discoveryApi: discoveryApiRef },
      factory: ({ discoveryApi }) =>
        new DefaultImpersonationApi({ discoveryApi }),
    }),
});

const impersonationHeader = AppRootWrapperBlueprint.make({
  name: 'impersonation',
  params: {
    component: ImpersonationRootWrapper,
  },
});

/**
 * An app module that lets permitted users sign in as another user.
 *
 * @public
 */
export const appModuleImpersonation = createFrontendModule({
  pluginId: 'app',
  extensions: [impersonationApi, impersonationHeader],
});
