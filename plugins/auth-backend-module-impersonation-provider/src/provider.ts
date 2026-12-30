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
  AuditorService,
  HttpAuthService,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import {
  Entity,
  parseEntityRef,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import {
  InputError,
  NotAllowedError,
  NotImplementedError,
  toError,
} from '@backstage/errors';
import {
  AuthProviderFactory,
  ClientAuthResponse,
  prepareBackstageIdentityResponse,
  ProfileInfo,
} from '@backstage/plugin-auth-node';
import { impersonateUserPermission } from '@backstage/plugin-impersonation-common';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { Request } from 'express';
import { decodeJwt } from 'jose';

/**
 * The provider info returned along with an impersonated session.
 */
type ImpersonationProviderInfo = {
  /** The entity ref of the user that is impersonating. */
  actorUserEntityRef: string;
};

/**
 * Reads the user that a session token was issued on behalf of, if any. The
 * token has already been verified at this point, so it only needs decoding.
 */
function readActor(req: Request): string | undefined {
  const token = req.headers.authorization?.match(/^Bearer[ ]+(\S+)$/i)?.[1];
  if (!token) {
    return undefined;
  }
  try {
    const { act } = decodeJwt(token);
    if (act && typeof act === 'object' && 'sub' in act) {
      return String(act.sub);
    }
  } catch {
    // Tokens that are not JWTs can't be the result of an impersonation
  }
  return undefined;
}

function readTargetUserEntityRef(req: Request): string {
  const userEntityRef = req.body?.userEntityRef;
  if (typeof userEntityRef !== 'string' || !userEntityRef) {
    throw new InputError(
      'The request body must contain the userEntityRef of the user to impersonate',
    );
  }
  let ref;
  try {
    ref = parseEntityRef(userEntityRef, { defaultKind: 'user' });
  } catch (error) {
    throw new InputError(
      `Invalid userEntityRef, ${toError(error).message}`,
      error,
    );
  }
  if (ref.kind.toLocaleLowerCase('en-US') !== 'user') {
    throw new InputError('Only user entities can be impersonated');
  }
  return stringifyEntityRef(ref);
}

function readProfile(entity: Entity): ProfileInfo {
  const profile = entity.spec?.profile as
    | { displayName?: unknown; email?: unknown; picture?: unknown }
    | undefined;
  const optionalString = (value: unknown) =>
    typeof value === 'string' ? value : undefined;
  return {
    displayName:
      optionalString(profile?.displayName) ??
      entity.metadata.title ??
      entity.metadata.name,
    email: optionalString(profile?.email),
    picture: optionalString(profile?.picture),
  };
}

/**
 * Creates an auth provider that lets a signed in user with the right
 * permission exchange their session for one as another catalog user.
 *
 * @internal
 */
export function createImpersonationProviderFactory(options: {
  httpAuth: HttpAuthService;
  permissions: PermissionsService;
  auditor: AuditorService;
  permissionsEnabled: boolean;
}): AuthProviderFactory {
  const { httpAuth, permissions, auditor, permissionsEnabled } = options;

  return ({ resolverContext }) => ({
    async start() {
      throw new NotImplementedError(
        'The impersonation provider only supports the refresh endpoint',
      );
    },

    async frameHandler() {
      throw new NotImplementedError(
        'The impersonation provider only supports the refresh endpoint',
      );
    },

    async refresh(req, res) {
      const credentials = await httpAuth.credentials(req, { allow: ['user'] });
      const actorUserEntityRef = credentials.principal.userEntityRef;

      const auditorEvent = await auditor.createEvent({
        eventId: 'user-impersonation',
        severityLevel: 'high',
        request: req,
        meta: {
          actorUserEntityRef,
          ...(typeof req.body?.userEntityRef === 'string' && {
            targetUserEntityRef: req.body.userEntityRef,
          }),
        },
      });

      try {
        if (!permissionsEnabled) {
          throw new NotAllowedError(
            'Impersonation requires the permission framework to be enabled',
          );
        }
        if (readActor(req)) {
          throw new NotAllowedError(
            'An impersonated session can not be used to impersonate another user',
          );
        }

        const targetUserEntityRef = readTargetUserEntityRef(req);
        if (targetUserEntityRef === actorUserEntityRef) {
          throw new InputError('You can not impersonate yourself');
        }

        const [decision] = await permissions.authorize(
          [{ permission: impersonateUserPermission }],
          { credentials },
        );
        if (decision.result !== AuthorizeResult.ALLOW) {
          throw new NotAllowedError(
            'You are not allowed to impersonate other users',
          );
        }

        const { entity } = await resolverContext.findCatalogUser({
          entityRef: targetUserEntityRef,
        });
        const { ownershipEntityRefs } =
          await resolverContext.resolveOwnershipEntityRefs(entity);

        const signInResult = await resolverContext.issueToken({
          claims: {
            sub: stringifyEntityRef(entity),
            ent: ownershipEntityRefs,
            // Marks the session as issued on behalf of the impersonating
            // user, following the actor claim of RFC 8693.
            act: { sub: actorUserEntityRef },
          },
        });

        const response: ClientAuthResponse<ImpersonationProviderInfo> = {
          profile: readProfile(entity),
          providerInfo: { actorUserEntityRef },
          backstageIdentity: prepareBackstageIdentityResponse(signInResult),
        };

        await auditorEvent.success({
          meta: { targetUserEntityRef: stringifyEntityRef(entity) },
        });

        res.json(response);
      } catch (error) {
        await auditorEvent.fail({ error: toError(error) });
        throw error;
      }
    },
  });
}
