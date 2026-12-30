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
  renderInTestApp,
  renderTestApp,
  TestApiProvider,
} from '@backstage/frontend-test-utils';
import { fetchApiRef, useApi } from '@backstage/frontend-plugin-api';
import { PageBlueprint } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { usePermission } from '@backstage/plugin-permission-react';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  ImpersonationApi,
  impersonationApiRef,
  ImpersonationStatus,
} from '../api';
import { ImpersonationRootWrapper } from './ImpersonationHeader';
import appModuleImpersonation from '..';

// The permission hook caches results between tests, so it's mocked instead
jest.mock('@backstage/plugin-permission-react', () => ({
  ...jest.requireActual('@backstage/plugin-permission-react'),
  usePermission: jest.fn(),
}));

const entities = [
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'User',
    metadata: { namespace: 'default', name: 'jane' },
    spec: { profile: { displayName: 'Jane Doe', email: 'jane@example.com' } },
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'User',
    metadata: { namespace: 'default', name: 'john' },
    spec: {},
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Group',
    metadata: { namespace: 'default', name: 'team-a' },
    spec: {},
  },
];

const session = {
  userEntityRef: 'user:default/jane',
  profile: { displayName: 'Jane Doe' },
  actorUserEntityRef: 'user:default/admin',
};

function mockImpersonationApi(status: ImpersonationStatus = {}) {
  return {
    getStatus: jest.fn(async () => status),
    getCredentials: jest.fn(async () => ({ token: 'token' })),
    impersonate: jest.fn(async () => {}),
    stopImpersonating: jest.fn(async () => {}),
    signOut: jest.fn(async () => {}),
  } satisfies ImpersonationApi;
}

async function renderHeader(options: {
  impersonationApi: ImpersonationApi;
  allowed?: boolean;
}) {
  jest.mocked(usePermission).mockReturnValue({
    loading: false,
    allowed: options.allowed ?? true,
  });
  const catalogApi = catalogApiMock({ entities });
  jest.spyOn(catalogApi, 'queryEntities');

  // Lets the impersonation status load
  await act(async () => {
    await renderInTestApp(
      <TestApiProvider
        apis={[
          [impersonationApiRef, options.impersonationApi],
          [catalogApiRef, catalogApi],
        ]}
      >
        <ImpersonationRootWrapper>
          <div>App content</div>
        </ImpersonationRootWrapper>
      </TestApiProvider>,
    );
  });
  return { catalogApi };
}

describe('appModuleImpersonation', () => {
  it('lets a permitted user pick a user and switch to them', async () => {
    const impersonationApi = mockImpersonationApi();
    const { catalogApi } = await renderHeader({ impersonationApi });

    expect(screen.getByText('App content')).toBeInTheDocument();
    const signIn = screen.getByRole('button', { name: 'Sign in as user' });
    expect(signIn).toBeDisabled();

    // Users are not loaded until the select is opened
    expect(catalogApi.queryEntities).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole('button', { name: /User to impersonate/ }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: /Jane Doe/ }),
    );
    expect(catalogApi.queryEntities).toHaveBeenCalledTimes(1);
    expect(catalogApi.queryEntities).toHaveBeenCalledWith(
      expect.objectContaining({ filter: { kind: 'User' } }),
    );
    expect(screen.queryByRole('option', { name: /team-a/ })).toBeNull();

    impersonationApi.impersonate.mockRejectedValueOnce(
      Object.assign(new Error('Request failed with 403 Forbidden'), {
        cause: new Error('You are not allowed to impersonate other users'),
      }),
    );
    await userEvent.click(signIn);
    expect(
      await screen.findByText('You are not allowed to impersonate other users'),
    ).toBeInTheDocument();

    await userEvent.click(signIn);
    expect(impersonationApi.impersonate).toHaveBeenCalledTimes(2);
    expect(impersonationApi.impersonate).toHaveBeenLastCalledWith(
      'user:default/jane',
    );
  });

  it('is hidden for users without permission', async () => {
    await renderHeader({
      impersonationApi: mockImpersonationApi(),
      allowed: false,
    });

    expect(screen.getByText('App content')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Impersonation' })).toBeNull();
  });

  it('shows the impersonated user with options to switch back and sign out', async () => {
    const impersonationApi = mockImpersonationApi({ session });
    // The impersonated user is not allowed to impersonate
    await renderHeader({ impersonationApi, allowed: false });

    expect(
      screen.getByRole('region', { name: 'Impersonation' }),
    ).toHaveTextContent('You are signed in as Jane Doe (user:default/jane)');
    expect(
      screen.queryByRole('button', { name: 'Sign in as user' }),
    ).toBeNull();

    // A failed action is reported and can be followed by another one
    impersonationApi.stopImpersonating.mockRejectedValueOnce(
      new Error('Could not switch back'),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Switch back to user:default/admin' }),
    );
    expect(
      await screen.findByText('Could not switch back'),
    ).toBeInTheDocument();
    expect(impersonationApi.stopImpersonating).toHaveBeenCalledTimes(1);
    expect(impersonationApi.signOut).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(impersonationApi.signOut).toHaveBeenCalledTimes(1);
    expect(impersonationApi.stopImpersonating).toHaveBeenCalledTimes(1);
  });

  it('makes requests from the app as the impersonated user', async () => {
    expect(appModuleImpersonation.$$type).toBe('@backstage/FrontendModule');

    const impersonationApi = mockImpersonationApi({ session });
    impersonationApi.getCredentials.mockResolvedValue({ token: 'jane-token' });
    const requestHeaders = new Array<string | null>();
    jest.spyOn(global, 'fetch').mockImplementation(async (input, init) => {
      requestHeaders.push(
        new Request(input, init).headers.get('authorization'),
      );
      return new Response('{}');
    });

    function TestPage() {
      const fetchApi = useApi(fetchApiRef);
      return (
        <button onClick={() => fetchApi.fetch('http://localhost/api/test')}>
          Fetch
        </button>
      );
    }

    renderTestApp({
      features: [appModuleImpersonation],
      extensions: [
        PageBlueprint.make({
          params: { path: '/', loader: async () => <TestPage /> },
        }),
      ],
      apis: [[impersonationApiRef, impersonationApi]],
      config: { backend: { baseUrl: 'http://localhost' } },
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Fetch' }));
    expect(requestHeaders).toEqual(['Bearer jane-token']);
    expect(
      await screen.findByRole('button', {
        name: 'Switch back to user:default/admin',
      }),
    ).toBeInTheDocument();
  });
});
