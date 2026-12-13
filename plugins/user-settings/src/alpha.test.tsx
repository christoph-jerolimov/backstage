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

import { translationApiRef } from '@backstage/frontend-plugin-api';
import {
  createExtensionTester,
  mockApis,
  renderInTestApp,
  renderTestApp,
} from '@backstage/frontend-test-utils';
import { catalogApiRef, entityRouteRef } from '@backstage/plugin-catalog-react';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { UserSettingsCardBlueprint } from '@backstage/plugin-user-settings-react/alpha';
import { screen } from '@testing-library/react';
import plugin from './alpha';

describe('user-settings general sub-page', () => {
  it('renders the built-in cards and cards from other extensions', async () => {
    const tester = createExtensionTester(
      plugin.getExtension('sub-page:user-settings/general'),
      { apis: [[translationApiRef, mockApis.translation()]] },
    )
      .add(plugin.getExtension('user-settings-card:user-settings/profile'))
      .add(plugin.getExtension('user-settings-card:user-settings/appearance'))
      .add(plugin.getExtension('user-settings-card:user-settings/identity'))
      .add(
        UserSettingsCardBlueprint.make({
          name: 'extra',
          params: {
            title: 'Extra',
            loader: async () => <div>Extra card content</div>,
          },
        }),
      );

    renderInTestApp(tester.reactElement(), {
      apis: [[catalogApiRef, catalogApiMock()]],
      mountedRoutes: {
        '/catalog/:namespace/:kind/:name': entityRouteRef,
      },
    });

    expect(await screen.findByText('Extra card content')).toBeInTheDocument();
    expect(await screen.findByText('Theme')).toBeInTheDocument();
    expect(await screen.findByText(/User Entity/)).toBeInTheDocument();

    const headings = await screen.findAllByRole('heading', { level: 3 });
    expect(headings.map(heading => heading.textContent)).toEqual([
      'Profile',
      'Appearance',
      'Backstage Identity',
      'Extra',
    ]);
  });

  it('shows the built-in cards when the plugin is installed in an app', async () => {
    renderTestApp({
      features: [plugin],
      apis: [[catalogApiRef, catalogApiMock()]],
      initialRouteEntries: ['/settings/general'],
    });

    expect(await screen.findByText('Theme')).toBeInTheDocument();

    const headings = await screen.findAllByRole('heading', { level: 3 });
    expect(headings.map(heading => heading.textContent)).toEqual([
      'Profile',
      'Appearance',
      'Backstage Identity',
    ]);
  });
});
