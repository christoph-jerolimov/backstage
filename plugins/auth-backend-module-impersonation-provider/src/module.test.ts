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
  mockCredentials,
  mockServices,
  startTestBackend,
} from '@backstage/backend-test-utils';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { decodeJwt } from 'jose';
import request from 'supertest';
import { authModuleImpersonationProvider } from './module';

const entities = [
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'User',
    metadata: { namespace: 'default', name: 'admin' },
    spec: { memberOf: [] },
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'User',
    metadata: { namespace: 'default', name: 'jane' },
    spec: {
      profile: { displayName: 'Jane Doe', email: 'jane@example.com' },
      memberOf: ['team-a'],
    },
    relations: [{ type: 'memberOf', targetRef: 'group:default/team-a' }],
  },
];

async function startBackend(options?: {
  permissionsEnabled?: boolean;
  allowedUserEntityRef?: string;
}) {
  const auditor = mockServices.auditor.mock();
  const auditorEvent = { success: jest.fn(), fail: jest.fn() };
  auditor.createEvent.mockResolvedValue(auditorEvent);

  const permissions = mockServices.permissions.mock({
    authorize: async (_requests, { credentials }) => [
      {
        result:
          mockCredentials.user(options?.allowedUserEntityRef).principal
            .userEntityRef ===
          (credentials.principal as { userEntityRef?: string }).userEntityRef
            ? AuthorizeResult.ALLOW
            : AuthorizeResult.DENY,
      },
    ],
  });

  const { server } = await startTestBackend({
    features: [
      import('@backstage/plugin-auth-backend'),
      authModuleImpersonationProvider,
      catalogServiceMock.factory({ entities }),
      permissions.factory,
      auditor.factory,
      mockServices.rootConfig.factory({
        data: {
          app: { baseUrl: 'http://localhost:3000' },
          permission: { enabled: options?.permissionsEnabled ?? true },
          auth: { providers: { impersonation: {} } },
        },
      }),
    ],
  });

  return { server, auditor, auditorEvent, permissions };
}

describe('authModuleImpersonationProvider', () => {
  it('issues a session for another user when permitted', async () => {
    const { server, auditor, auditorEvent } = await startBackend({
      allowedUserEntityRef: 'user:default/admin',
    });

    const res = await request(server)
      .post('/api/auth/impersonation/refresh')
      .set('Authorization', mockCredentials.user.header('user:default/admin'))
      .send({ userEntityRef: 'user:default/jane' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      profile: { displayName: 'Jane Doe', email: 'jane@example.com' },
      providerInfo: { actorUserEntityRef: 'user:default/admin' },
      backstageIdentity: {
        token: expect.any(String),
        expiresInSeconds: expect.any(Number),
        identity: {
          type: 'user',
          userEntityRef: 'user:default/jane',
          ownershipEntityRefs: ['user:default/jane', 'group:default/team-a'],
        },
      },
    });
    expect(decodeJwt(res.body.backstageIdentity.token)).toMatchObject({
      sub: 'user:default/jane',
      act: { sub: 'user:default/admin' },
    });

    expect(auditor.createEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: 'user-impersonation',
        severityLevel: 'high',
        meta: {
          actorUserEntityRef: 'user:default/admin',
          targetUserEntityRef: 'user:default/jane',
        },
      }),
    );
    expect(auditorEvent.success).toHaveBeenCalledWith({
      meta: { targetUserEntityRef: 'user:default/jane' },
    });
    expect(auditorEvent.fail).not.toHaveBeenCalled();

    // An impersonated session can not be used to impersonate yet another user
    const chained = await request(server)
      .post('/api/auth/impersonation/refresh')
      .set('Authorization', `Bearer ${res.body.backstageIdentity.token}`)
      .send({ userEntityRef: 'user:default/admin' });
    expect(chained.status).toBeGreaterThanOrEqual(400);
    expect(chained.body.backstageIdentity).toBeUndefined();

    // The permission is exposed through the auth plugin
    const metadata = await request(server)
      .get('/api/auth/.well-known/backstage/permissions/metadata')
      .set('Authorization', mockCredentials.service.header());
    expect(metadata.status).toBe(200);
    expect(metadata.body.permissions).toEqual([
      expect.objectContaining({ name: 'auth.user.impersonate' }),
    ]);
  });

  it('rejects requests that are not allowed to impersonate', async () => {
    const { server, auditorEvent } = await startBackend({
      allowedUserEntityRef: 'user:default/admin',
    });
    const refresh = (authorization: string, body: object) =>
      request(server)
        .post('/api/auth/impersonation/refresh')
        .set('Authorization', authorization)
        .send(body);
    const admin = mockCredentials.user.header('user:default/admin');

    // Missing or non-user credentials
    const unauthenticated = await refresh(mockCredentials.none.header(), {
      userEntityRef: 'user:default/jane',
    });
    expect(unauthenticated.status).toBe(401);
    const service = await refresh(mockCredentials.service.header(), {
      userEntityRef: 'user:default/jane',
    });
    expect(service.status).toBe(403);

    // Users without the permission
    const denied = await refresh(
      mockCredentials.user.header('user:default/jane'),
      { userEntityRef: 'user:default/admin' },
    );
    expect(denied.status).toBe(403);
    expect(denied.body.error.message).toBe(
      'You are not allowed to impersonate other users',
    );
    expect(auditorEvent.fail).toHaveBeenCalledWith({
      error: expect.objectContaining({ name: 'NotAllowedError' }),
    });

    // Invalid targets
    expect((await refresh(admin, {})).status).toBe(400);
    expect(
      (await refresh(admin, { userEntityRef: 'user:default/admin' })).status,
    ).toBe(400);
    expect(
      (await refresh(admin, { userEntityRef: 'group:default/team-a' })).status,
    ).toBe(400);
    expect(
      (await refresh(admin, { userEntityRef: 'user:default/missing' })).status,
    ).toBe(404);

    // The other provider endpoints are not supported
    expect(
      (await request(server).get('/api/auth/impersonation/start')).status,
    ).toBe(501);

    expect(auditorEvent.success).not.toHaveBeenCalled();
  });

  it('rejects all requests when the permission framework is disabled', async () => {
    const { server, permissions } = await startBackend({
      permissionsEnabled: false,
      allowedUserEntityRef: 'user:default/admin',
    });

    const res = await request(server)
      .post('/api/auth/impersonation/refresh')
      .set('Authorization', mockCredentials.user.header('user:default/admin'))
      .send({ userEntityRef: 'user:default/jane' });

    expect(res.status).toBe(403);
    expect(res.body.error.message).toBe(
      'Impersonation requires the permission framework to be enabled',
    );
    expect(permissions.authorize).not.toHaveBeenCalled();
  });
});
