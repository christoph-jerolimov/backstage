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

import { ComponentProps } from 'react';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/frontend-test-utils';
import { identityApiRef } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { usePermission } from '@backstage/plugin-permission-react';
import { SignInPageProps } from '@backstage/plugin-app-react';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ImpersonationApi, impersonationApiRef } from '../api';
import { ImpersonationRootWrapper } from './ImpersonationHeader';
import { withImpersonation } from './withImpersonation';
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
  actorUserEntityRef: 'user:default/admin',
};

function mockImpersonationApi(
  overrides?: Partial<ImpersonationApi>,
): jest.Mocked<ImpersonationApi> {
  return {
    isAvailable: jest.fn(() => true),
    getSession: jest.fn(() => undefined),
    getError: jest.fn(() => undefined),
    impersonate: jest.fn(async () => {}),
    stopImpersonating: jest.fn(async () => {}),
    createIdentityApi: jest.fn(async identityApi => identityApi),
    ...overrides,
  } as jest.Mocked<ImpersonationApi>;
}

async function renderHeader(options: {
  impersonationApi: ImpersonationApi;
  allowed?: boolean;
  identityApi?: ComponentProps<typeof TestApiProvider>['apis'][number][1];
}) {
  jest.mocked(usePermission).mockReturnValue({
    loading: false,
    allowed: options.allowed ?? true,
  });
  const catalogApi = catalogApiMock({ entities });
  jest.spyOn(catalogApi, 'queryEntities');

  // Lets the initial profile lookup settle
  await act(async () => {
    await renderInTestApp(
      <TestApiProvider
        apis={[
          [impersonationApiRef, options.impersonationApi],
          [catalogApiRef, catalogApi],
          [
            identityApiRef,
            options.identityApi ??
              mockApis.identity({ userEntityRef: 'user:default/admin' }),
          ],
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
  it('is the default export', () => {
    expect(appModuleImpersonation.$$type).toBe('@backstage/FrontendModule');
  });

  it('lets a permitted user pick a user and sign in as them', async () => {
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

  it.each([
    ['users without permission', {}, false],
    [
      'apps without a prepared sign-in page',
      { isAvailable: () => false },
      true,
    ],
  ])('is hidden for %s', async (_name, overrides, allowed) => {
    await renderHeader({
      impersonationApi: mockImpersonationApi(overrides),
      allowed,
    });

    expect(screen.getByText('App content')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Impersonation' })).toBeNull();
  });

  it('shows the impersonated user with options to switch back and sign out', async () => {
    const impersonationApi = mockImpersonationApi({
      getSession: () => session,
    });
    const identityApi = mockApis.identity({
      userEntityRef: 'user:default/jane',
      displayName: 'Jane Doe',
    });
    jest.spyOn(identityApi, 'signOut');
    // The impersonated user is not allowed to impersonate
    await renderHeader({ impersonationApi, identityApi, allowed: false });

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
    expect(identityApi.signOut).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(identityApi.signOut).toHaveBeenCalledTimes(1);
    expect(impersonationApi.stopImpersonating).toHaveBeenCalledTimes(1);
  });

  it('wraps the identity of a sign-in page', async () => {
    const actor = mockApis.identity({ userEntityRef: 'user:default/admin' });
    const impersonated = mockApis.identity({
      userEntityRef: 'user:default/jane',
    });
    const impersonationApi = mockImpersonationApi({
      createIdentityApi: jest.fn(async () => impersonated),
    });
    const onSignInSuccess = jest.fn();

    const SignInPage = withImpersonation((props: SignInPageProps) => (
      <button onClick={() => props.onSignInSuccess(actor)}>Sign in</button>
    ));

    await renderInTestApp(
      <TestApiProvider apis={[[impersonationApiRef, impersonationApi]]}>
        <SignInPage onSignInSuccess={onSignInSuccess} />
      </TestApiProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() =>
      expect(onSignInSuccess).toHaveBeenCalledWith(impersonated),
    );
    expect(impersonationApi.createIdentityApi).toHaveBeenCalledWith(actor);
  });
});
