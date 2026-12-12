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

import { ComponentType } from 'react';
import { ApiProvider, LocalStorageFeatureFlags } from '@backstage/core-app-api';
import { featureFlagsApiRef } from '@backstage/core-plugin-api';
import { coreApis, DialogApiDialog } from '@backstage/frontend-plugin-api';
import { TestApiRegistry, renderInTestApp } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserSettingsFeatureFlags } from './UserSettingsFeatureFlags';

describe('<UserSettingsFeatureFlags />', () => {
  const dialogApi = { open: jest.fn() };

  async function renderFeatureFlags(options?: { withDialogApi: boolean }) {
    const featureFlagsApi = new LocalStorageFeatureFlags();
    featureFlagsApi.registerFlag({ name: 'flag-a', pluginId: 'test' });
    featureFlagsApi.registerFlag({ name: 'flag-b', pluginId: 'test' });

    const apis =
      options?.withDialogApi === false
        ? TestApiRegistry.from([featureFlagsApiRef, featureFlagsApi])
        : TestApiRegistry.from(
            [featureFlagsApiRef, featureFlagsApi],
            [coreApis.dialog, dialogApi],
          );

    const rendered = await renderInTestApp(
      <ApiProvider apis={apis}>
        <UserSettingsFeatureFlags />
      </ApiProvider>,
    );
    return { ...rendered, featureFlagsApi };
  }

  beforeEach(() => {
    window.localStorage.clear();
    jest.clearAllMocks();
  });

  it('asks to reload the page when leaving with changed feature flags', async () => {
    const { unmount, featureFlagsApi } = await renderFeatureFlags();

    await userEvent.click(screen.getByText('flag-a'));
    expect(featureFlagsApi.isActive('flag-a')).toBe(true);
    expect(dialogApi.open).not.toHaveBeenCalled();

    unmount();
    expect(dialogApi.open).toHaveBeenCalledTimes(1);

    const dialog = {
      close: jest.fn(),
      update: jest.fn(),
      result: jest.fn(),
    } as DialogApiDialog;
    const ReloadDialog: ComponentType<{ dialog: DialogApiDialog }> =
      dialogApi.open.mock.calls[0][0];
    await renderInTestApp(<ReloadDialog dialog={dialog} />);

    expect(await screen.findByText('Reload the page?')).toBeInTheDocument();
    expect(
      screen.getByText(/Reloading the page is recommended/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(dialog.close).toHaveBeenCalledTimes(1);
  });

  it('does not ask to reload the page when no feature flag ended up changed', async () => {
    const { unmount } = await renderFeatureFlags();

    await userEvent.click(screen.getByText('flag-a'));
    await userEvent.click(screen.getByText('flag-b'));
    await userEvent.click(screen.getByText('flag-a'));
    await userEvent.click(screen.getByText('flag-b'));

    unmount();
    expect(dialogApi.open).not.toHaveBeenCalled();
  });

  it('falls back to a browser confirmation without the dialog API', async () => {
    jest.useFakeTimers();
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
    try {
      const { unmount } = await renderFeatureFlags({ withDialogApi: false });

      await userEvent.click(screen.getByText('flag-b'), {
        advanceTimers: jest.advanceTimersByTime,
      });
      unmount();
      jest.runOnlyPendingTimers();

      expect(confirm).toHaveBeenCalledWith(
        expect.stringContaining('Reload the page?'),
      );
      expect(dialogApi.open).not.toHaveBeenCalled();
    } finally {
      confirm.mockRestore();
      jest.useRealTimers();
    }
  });
});
