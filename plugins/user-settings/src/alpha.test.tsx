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
  createExtensionTester,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { catalogApiRef, entityRouteRef } from '@backstage/plugin-catalog-react';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { UserSettingsCardBlueprint } from '@backstage/plugin-user-settings-react/alpha';
import { screen } from '@testing-library/react';
import plugin from './alpha';

describe('user-settings general sub-page', () => {
  it('renders cards from other extensions after the built-in cards', async () => {
    const tester = createExtensionTester(
      plugin.getExtension('sub-page:user-settings/general'),
    )
      .add(
        UserSettingsCardBlueprint.make({
          name: 'first',
          params: { loader: async () => <div>First extra card</div> },
        }),
      )
      .add(
        UserSettingsCardBlueprint.make({
          name: 'second',
          params: { loader: async () => <div>Second extra card</div> },
        }),
      );

    renderInTestApp(tester.reactElement(), {
      apis: [[catalogApiRef, catalogApiMock()]],
      mountedRoutes: {
        '/catalog/:namespace/:kind/:name': entityRouteRef,
      },
    });

    const first = await screen.findByText('First extra card');
    const second = await screen.findByText('Second extra card');
    const appearance = await screen.findByText('Appearance');

    expect(
      appearance.compareDocumentPosition(first) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
