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

import { mockApis, registerMswTestHooks } from '@backstage/frontend-test-utils';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { DefaultImpersonationApi } from './DefaultImpersonationApi';

const STORAGE_KEY = '@backstage/plugin-app-module-impersonation:user';

describe('DefaultImpersonationApi', () => {
  const server = setupServer();
  registerMswTestHooks(server);

  const requests = new Array<{ authorization: string | null; body: unknown }>();
  let expiresInSeconds = 3600;

  function setup() {
    const storage = window.sessionStorage;
    const reload = jest.fn();
    const identityApi = mockApis.identity({
      userEntityRef: 'user:default/admin',
      token: 'admin-token',
      displayName: 'Admin',
    });
    jest.spyOn(identityApi, 'signOut');
    const api = new DefaultImpersonationApi({
      discoveryApi: mockApis.discovery(),
      identityApi,
      storage,
      reload,
    });
    return { api, identityApi, storage, reload };
  }

  beforeEach(() => {
    window.sessionStorage.clear();
    requests.length = 0;
    expiresInSeconds = 3600;
    server.use(
      http.post(
        'http://example.com/api/auth/impersonation/refresh',
        async ({ request }) => {
          const body = (await request.json()) as { userEntityRef: string };
          requests.push({
            authorization: request.headers.get('authorization'),
            body,
          });
          if (body.userEntityRef !== 'user:default/jane') {
            return HttpResponse.json(
              {
                error: { name: 'NotAllowedError', message: 'Nope' },
                response: { statusCode: 403 },
              },
              { status: 403 },
            );
          }
          return HttpResponse.json({
            profile: { displayName: 'Jane Doe' },
            providerInfo: { actorUserEntityRef: 'user:default/admin' },
            backstageIdentity: {
              token: `jane-token-${requests.length}`,
              expiresInSeconds,
              identity: {
                type: 'user',
                userEntityRef: 'user:default/jane',
                ownershipEntityRefs: ['user:default/jane'],
              },
            },
          });
        },
      ),
    );
  });

  it('acts as the signed in user until an impersonation is started', async () => {
    const { api, storage, reload } = setup();

    await expect(api.getStatus()).resolves.toEqual({});
    await expect(api.getCredentials()).resolves.toEqual({
      token: 'admin-token',
    });
    expect(requests).toEqual([]);

    // A rejected switch leaves everything as it was
    await expect(api.impersonate('user:default/other')).rejects.toMatchObject({
      name: 'ResponseError',
      cause: { name: 'NotAllowedError', message: 'Nope' },
    });
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    expect(reload).not.toHaveBeenCalled();

    // An accepted switch is stored and applied by reloading the page
    await api.impersonate('user:default/jane');
    expect(requests[1]).toEqual({
      authorization: 'Bearer admin-token',
      body: { userEntityRef: 'user:default/jane' },
    });
    expect(storage.getItem(STORAGE_KEY)).toBe('user:default/jane');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('acts as the impersonated user after a reload', async () => {
    const { api, identityApi, storage, reload } = setup();
    storage.setItem(STORAGE_KEY, 'user:default/jane');
    expiresInSeconds = 60;

    await expect(api.getStatus()).resolves.toEqual({
      session: {
        userEntityRef: 'user:default/jane',
        profile: { displayName: 'Jane Doe' },
        actorUserEntityRef: 'user:default/admin',
      },
    });
    expect(requests).toHaveLength(1);

    // The token is about to expire, so it's refreshed once for all callers
    expiresInSeconds = 3600;
    await expect(
      Promise.all([api.getCredentials(), api.getCredentials()]),
    ).resolves.toEqual([{ token: 'jane-token-2' }, { token: 'jane-token-2' }]);
    await expect(api.getCredentials()).resolves.toEqual({
      token: 'jane-token-2',
    });
    expect(requests).toHaveLength(2);
    expect(requests[1].authorization).toBe('Bearer admin-token');

    await api.stopImpersonating();
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    expect(reload).toHaveBeenCalledTimes(1);

    storage.setItem(STORAGE_KEY, 'user:default/jane');
    await api.signOut();
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    expect(identityApi.signOut).toHaveBeenCalledTimes(1);
  });

  it('falls back to the signed in user if the impersonation can not be resumed', async () => {
    const { api, storage } = setup();
    storage.setItem(STORAGE_KEY, 'user:default/other');

    await expect(api.getStatus()).resolves.toEqual({
      error: expect.objectContaining({
        name: 'ResponseError',
        cause: expect.objectContaining({ message: 'Nope' }),
      }),
    });
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    await expect(api.getCredentials()).resolves.toEqual({
      token: 'admin-token',
    });
  });
});
