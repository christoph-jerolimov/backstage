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

import { LocalStorageFeatureFlags } from '@backstage/core-app-api';
import { featureFlagsApiRef } from '@backstage/core-plugin-api';
import { DialogApi, dialogApiRef } from '@backstage/frontend-plugin-api';
import { TestApiProvider, renderInTestApp } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserSettingsFeatureFlags } from './UserSettingsFeatureFlags';
import { FeatureFlagsReloadDialog } from './FeatureFlagsReloadDialog';

describe('<UserSettingsFeatureFlags />', () => {
  afterEach(() => {
    window.localStorage.clear();
    jest.restoreAllMocks();
  });

  function setup(options?: { withDialogApi?: boolean }) {
    const featureFlagsApi = new LocalStorageFeatureFlags();
    featureFlagsApi.registerFlag({ name: 'flag-a', pluginId: 'test' });
    featureFlagsApi.registerFlag({ name: 'flag-b', pluginId: 'test' });

    const close = jest.fn();
    const dialogApi: jest.Mocked<DialogApi> = {
      open: jest.fn().mockReturnValue({
        close,
        update: jest.fn(),
        result: () => new Promise(() => {}),
      }),
    };

    const content = (
      <TestApiProvider
        apis={[
          [featureFlagsApiRef, featureFlagsApi],
          ...(options?.withDialogApi === false
            ? []
            : [[dialogApiRef, dialogApi] as const]),
        ]}
      >
        <UserSettingsFeatureFlags />
      </TestApiProvider>
    );

    return { featureFlagsApi, dialogApi, close, content };
  }

  it('recommends a reload when leaving the page with changed flags', async () => {
    const { featureFlagsApi, dialogApi, close, content } = setup();
    const { unmount } = await renderInTestApp(content);

    await userEvent.click(screen.getByText('flag-a'));
    expect(featureFlagsApi.isActive('flag-a')).toBe(true);
    expect(dialogApi.open).not.toHaveBeenCalled();

    unmount();
    expect(dialogApi.open).toHaveBeenCalledTimes(1);
    expect(dialogApi.open).toHaveBeenCalledWith(FeatureFlagsReloadDialog);

    // The dialog reports the choice of the user
    const dialog = { close, update: jest.fn(), result: jest.fn() };
    await renderInTestApp(<FeatureFlagsReloadDialog dialog={dialog} />);
    expect(
      await screen.findByText('Reload to apply feature flags?'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(close).toHaveBeenLastCalledWith(false);
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(close).toHaveBeenLastCalledWith(true);
  });

  it('does not ask when no flag ends up changed', async () => {
    const { featureFlagsApi, dialogApi, content } = setup();
    const { unmount } = await renderInTestApp(content);

    await userEvent.click(screen.getByText('flag-b'));
    await userEvent.click(screen.getByText('flag-b'));
    expect(featureFlagsApi.isActive('flag-b')).toBe(false);

    unmount();
    expect(dialogApi.open).not.toHaveBeenCalled();
  });

  it('falls back to a browser confirmation without the dialog API', async () => {
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
    const { content } = setup({ withDialogApi: false });
    const { unmount } = await renderInTestApp(content);

    await userEvent.click(screen.getByText('flag-a'));
    unmount();

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveBeenCalledWith(
      expect.stringContaining('Reload to apply feature flags?'),
    );
  });
});
