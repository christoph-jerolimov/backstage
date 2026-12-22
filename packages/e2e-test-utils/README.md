# @backstage/e2e-test-utils

Shared utilities for end-to-end tests of Backstage apps and plugins, based on [Playwright](https://playwright.dev/).

## Installation

Install the package via Yarn:

```sh
cd <package-dir> # if within a monorepo
yarn add --dev @backstage/e2e-test-utils @playwright/test
```

## Playwright configuration

Use `generateProjects` in your `playwright.config.ts` to create a Playwright project for each package in your monorepo that has an `e2e-tests` folder:

```ts
import { defineConfig } from '@playwright/test';
import { generateProjects } from '@backstage/e2e-test-utils/playwright';

export default defineConfig({
  projects: generateProjects(),
});
```

## Writing tests

Import `test` and `expect` from this package instead of `@playwright/test` to get access to the `backstage` fixture. It provides helpers for common interactions with a Backstage app, so that your tests don't depend on how the app implements them:

```ts
import { test, expect } from '@backstage/e2e-test-utils/playwright';

test('shows the catalog in dark mode', async ({ backstage, page }) => {
  await backstage.settings.setTheme('dark');
  await backstage.signInAsGuest();

  await backstage.sidebar.navigateTo('Catalog');

  await expect(page.getByRole('heading', { name: 'Catalog' })).toBeVisible();
});
```

The following helpers are available:

| Helper                                     | Description                                                                 |
| ------------------------------------------ | --------------------------------------------------------------------------- |
| `backstage.signInAsGuest()`                | Signs in through the guest option on the sign-in page.                      |
| `backstage.sidebar.root()`                 | Locator for the sidebar.                                                    |
| `backstage.sidebar.item(name)`             | Locator for a sidebar link with the given text.                             |
| `backstage.sidebar.navigateTo(name)`       | Clicks the sidebar link with the given text.                                |
| `backstage.settings.setTheme(themeId)`     | Selects an app theme, such as `light` or `dark`, or `auto` for the default. |
| `backstage.settings.setLanguage(language)` | Selects one of the languages that are available in the app.                 |

The theme and language helpers apply the selection to the current page and to every page that is loaded afterwards, without going through the settings page.

If you don't want to use the fixture, create the helpers for any Playwright page with `createBackstagePage`:

```ts
import { test } from '@playwright/test';
import { createBackstagePage } from '@backstage/e2e-test-utils/playwright';

test('signs in', async ({ page }) => {
  const backstage = createBackstagePage(page);
  await backstage.signInAsGuest();
});
```

## Failing on browser errors

Call `failOnBrowserErrors` at the top of a test file to make its tests fail if the browser logs an error or if there is an uncaught exception:

```ts
import { failOnBrowserErrors } from '@backstage/e2e-test-utils/playwright';

failOnBrowserErrors();
```
