# @backstage/plugin-app-module-impersonation

An app module that lets permitted users switch to another user after signing in, to see Backstage the way that user sees it.

The module adds a header above the app:

- Users that are allowed to impersonate can pick a user from the catalog and switch to them.
- While signed in as another user, the header shows who that is, with options to switch back to the original user or to sign out completely.

Other users don't see the header.

This module only supports the new frontend system, and requires the [`@backstage/plugin-auth-backend-module-impersonation-provider`](../auth-backend-module-impersonation-provider/README.md) backend module, which also describes how to control who is allowed to impersonate.

## Installation

Add the package to your app:

```bash
# From your Backstage root directory
yarn --cwd packages/app add @backstage/plugin-app-module-impersonation
```

The module is installed automatically if your app uses [feature discovery](https://backstage.io/docs/frontend-system/architecture/app#feature-discovery). Otherwise, add it to your app:

```tsx
// In packages/app/src/App.tsx
import impersonationModule from '@backstage/plugin-app-module-impersonation';

const app = createApp({
  features: [
    // ...
    impersonationModule,
  ],
});
```

## Behavior

- While impersonating, requests from the app to the backend are made as the impersonated user, and permissions are checked for that user. The module replaces the fetch and permission APIs of the app to do this, so it can't be combined with other replacements of those APIs.
- The identity of the signed in user is unchanged. Parts of the app that read it directly, such as the profile in the settings or filters for what the user owns, still reflect the signed in user.
- Switching user reloads the page, so that everything is loaded again as the new user.
- An impersonation is limited to the browser tab it was started in, and ends when the tab is closed or the user signs out.
- The users in the header are loaded from the catalog when the list is opened, and are searched as you type.
- While the header is shown, the app is laid out below it and scrolls within that space, instead of scrolling the browser window.

## Links

- [Backstage](https://backstage.io)
- [Repository](https://github.com/backstage/backstage/tree/master/plugins/app-module-impersonation)
