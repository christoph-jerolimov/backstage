# Auth Module: Impersonation Provider

This module adds an `impersonation` auth provider to `@backstage/plugin-auth-backend`. It lets a signed in user with the right permission exchange their session for one as another user in the catalog, to see Backstage the way that user sees it.

Use it together with [`@backstage/plugin-app-module-impersonation`](../app-module-impersonation/README.md), which adds the user interface for switching user.

> [!WARNING]
> A user that is allowed to impersonate can act as any other user, with all of the access that user has in Backstage. Only grant the permission to trusted administrators.

## Installation

Add the package to your backend:

```bash
# From your Backstage root directory
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-impersonation-provider
```

Then add the module to your backend:

```ts
// In packages/backend/src/index.ts
const backend = createBackend();
backend.add(
  import('@backstage/plugin-auth-backend-module-impersonation-provider'),
);
```

Finally, enable the provider in your configuration. The provider has no options:

```yaml
# In app-config.yaml
auth:
  providers:
    impersonation: {}
```

The provider requires the [permission framework](https://backstage.io/docs/permissions/overview) to be enabled with `permission.enabled: true`. Without it, all requests to impersonate are rejected.

## Controlling who can impersonate

The provider checks the `auth.user.impersonate` permission, which is exported as `impersonateUserPermission` from `@backstage/plugin-impersonation-common`. Allow it in your [permission policy](https://backstage.io/docs/permissions/writing-a-policy) for the users that should be able to impersonate, and deny it for everyone else:

```ts
import { impersonateUserPermission } from '@backstage/plugin-impersonation-common';
import {
  AuthorizeResult,
  isPermission,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';

class MyPermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (isPermission(request.permission, impersonateUserPermission)) {
      const isAdmin = user?.info.ownershipEntityRefs.includes(
        'group:default/backstage-admins',
      );
      return {
        result: isAdmin ? AuthorizeResult.ALLOW : AuthorizeResult.DENY,
      };
    }

    // ... the rest of your policy
    return { result: AuthorizeResult.ALLOW };
  }
}
```

> [!CAUTION]
> A policy that allows every request, such as the one in `@backstage/plugin-permission-backend-module-allow-all-policy`, lets every signed in user impersonate any other user.

## How it works

The provider only implements the `refresh` endpoint of an auth provider. A `POST` request to `/api/auth/impersonation/refresh` with the Backstage token of the signed in user and a JSON body of `{ "userEntityRef": "user:default/jane" }` returns a regular sign-in response for that user.

- The user to impersonate must exist in the catalog. Their ownership is resolved the same way as when they sign in themselves.
- The issued token carries an `act` claim with the entity ref of the user that requested it.
- An impersonated session can't be used to impersonate yet another user.
- Each request is recorded by the [auditor service](https://backstage.io/docs/backend-system/core-services/auditor) as a `user-impersonation` event, with both the impersonating and the impersonated user.

An issued token is valid until it expires, even if the permission to impersonate is revoked in the meantime.

## Limitations

Impersonation only applies to the Backstage identity. Access tokens for other systems, such as GitHub or a Kubernetes cluster, still belong to the user that originally signed in, so anything that those systems decide access for is unaffected.

## Links

- [Backstage](https://backstage.io)
- [Repository](https://github.com/backstage/backstage/tree/master/plugins/auth-backend-module-impersonation-provider)
