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
  ExtensionBoundary,
  coreExtensionData,
  createExtensionBlueprint,
} from '@backstage/frontend-plugin-api';

/**
 * A blueprint for creating cards for the general tab of the user settings
 * page.
 *
 * @alpha
 * @example
 * ```tsx
 * const myCard = UserSettingsCardBlueprint.make({
 *   name: 'my-card',
 *   params: {
 *     loader: () => import('./MyCard').then(m => <m.MyCard />),
 *   },
 * });
 * ```
 */
export const UserSettingsCardBlueprint = createExtensionBlueprint({
  kind: 'user-settings-card',
  attachTo: { id: 'sub-page:user-settings/general', input: 'cards' },
  output: [coreExtensionData.reactElement],
  *factory(params: { loader: () => Promise<JSX.Element> }, { node }) {
    yield coreExtensionData.reactElement(
      ExtensionBoundary.lazy(node, params.loader),
    );
  },
});
