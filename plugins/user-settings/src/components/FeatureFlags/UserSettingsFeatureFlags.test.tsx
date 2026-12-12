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

import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import {
  FeatureFlag,
  FeatureFlagsApi,
  featureFlagsApiRef,
  FeatureFlagState,
} from '@backstage/core-plugin-api';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserSettingsFeatureFlags } from './UserSettingsFeatureFlags';

function createFeatureFlagsApi(flags: FeatureFlag[], active: string[] = []) {
  const activeFlags = new Set(active);
  return {
    registerFlag: jest.fn(),
    getRegisteredFlags: () => flags,
    isActive: name => activeFlags.has(name),
    save: jest.fn(({ states }) => {
      for (const [name, state] of Object.entries(states)) {
        if (state === FeatureFlagState.Active) {
          activeFlags.add(name);
        } else {
          activeFlags.delete(name);
        }
      }
    }),
  } satisfies FeatureFlagsApi;
}

describe('<UserSettingsFeatureFlags />', () => {
  it('lists, toggles and filters feature flags', async () => {
    const api = createFeatureFlagsApi(
      [
        { name: 'flag-with-description', pluginId: 'a', description: 'Hello' },
        { name: 'flag-from-plugin', pluginId: 'catalog' },
        { name: 'flag-from-app', pluginId: '' },
        ...Array.from({ length: 8 }, (_, i) => ({
          name: `other-${i}`,
          pluginId: 'other',
        })),
      ],
      ['flag-from-app'],
    );

    await renderInTestApp(
      <TestApiProvider apis={[[featureFlagsApiRef, api]]}>
        <UserSettingsFeatureFlags />
      </TestApiProvider>,
    );

    expect(
      screen.getByRole('heading', { name: 'Feature Flags' }),
    ).toBeInTheDocument();

    // Active flags are listed first
    const switches = screen.getAllByRole('switch');
    expect(switches).toHaveLength(11);
    expect(switches[0]).toHaveAccessibleName('flag-from-app');
    expect(switches[0]).toBeChecked();
    expect(switches[0]).toHaveAccessibleDescription(
      'Registered in the application',
    );

    const described = screen.getByRole('switch', {
      name: 'flag-with-description',
    });
    expect(described).toHaveAccessibleDescription('Hello');

    const fromPlugin = screen.getByRole('switch', { name: 'flag-from-plugin' });
    expect(fromPlugin).toHaveAccessibleDescription(
      'Registered in catalog plugin',
    );
    expect(fromPlugin).not.toBeChecked();

    await userEvent.click(fromPlugin);
    expect(api.save).toHaveBeenLastCalledWith({
      states: { 'flag-from-plugin': FeatureFlagState.Active },
      merge: true,
    });
    expect(fromPlugin).toBeChecked();

    await userEvent.click(fromPlugin);
    expect(api.save).toHaveBeenLastCalledWith({
      states: { 'flag-from-plugin': FeatureFlagState.None },
      merge: true,
    });
    expect(fromPlugin).not.toBeChecked();

    await userEvent.type(screen.getByRole('searchbox'), 'FLAG-');
    expect(screen.getAllByRole('switch')).toHaveLength(3);

    await userEvent.click(screen.getByRole('button', { name: /clear/i }));
    expect(screen.getAllByRole('switch')).toHaveLength(11);
  });

  it('shows an empty state and no filter when there are few or no flags', async () => {
    const { unmount } = await renderInTestApp(
      <TestApiProvider apis={[[featureFlagsApiRef, createFeatureFlagsApi([])]]}>
        <UserSettingsFeatureFlags />
      </TestApiProvider>,
    );

    expect(
      screen.getByRole('heading', { name: 'No Feature Flags' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Read More' })).toHaveAttribute(
      'href',
      'https://backstage.io/docs/api/utility-apis',
    );
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    unmount();

    await renderInTestApp(
      <TestApiProvider
        apis={[
          [
            featureFlagsApiRef,
            createFeatureFlagsApi([{ name: 'only-flag', pluginId: 'a' }]),
          ],
        ]}
      >
        <UserSettingsFeatureFlags />
      </TestApiProvider>,
    );
    expect(
      screen.getByRole('switch', { name: 'only-flag' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });
});
