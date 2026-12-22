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

import { Locator, Page } from '@playwright/test';

// These match the keys used by the app to persist the user's selection.
const THEME_STORAGE_KEY = 'theme';
const LANGUAGE_STORAGE_KEY = 'language';

/**
 * Helpers for interacting with the sidebar of a Backstage app.
 *
 * @public
 */
export interface BackstageSidebar {
  /**
   * The sidebar navigation landmark.
   */
  root(): Locator;

  /**
   * A link in the sidebar, matched by its exact text.
   */
  item(name: string | RegExp): Locator;

  /**
   * Clicks the sidebar link with the given text.
   */
  navigateTo(name: string | RegExp): Promise<void>;
}

/**
 * Helpers for changing the user settings of a Backstage app.
 *
 * @public
 */
export interface BackstageSettings {
  /**
   * Selects the app theme with the given ID, for example `light` or `dark`.
   * Pass `auto` to follow the color scheme preferred by the browser.
   *
   * @remarks
   *
   * The selection is applied to the current page and to every page that is
   * loaded afterwards. A theme that is selected through the settings page later
   * in the test is therefore reset on the next page load.
   */
  setTheme(themeId: string): Promise<void>;

  /**
   * Selects the app language, for example `en` or `de`.
   *
   * @remarks
   *
   * The language must be one of the languages that are available in the app.
   * The selection is applied to the current page and to every page that is
   * loaded afterwards. A language that is selected through the settings page
   * later in the test is therefore reset on the next page load.
   */
  setLanguage(language: string): Promise<void>;
}

/**
 * Options for {@link BackstagePage.signInAsGuest}.
 *
 * @public
 */
export interface SignInAsGuestOptions {
  /**
   * The text of the guest sign-in button. Defaults to `Enter`.
   */
  buttonName?: string | RegExp;
}

/**
 * Helpers for common interactions with a Backstage app.
 *
 * @public
 */
export interface BackstagePage {
  /**
   * The Playwright page that the helpers act on.
   */
  readonly page: Page;

  /**
   * Helpers for the sidebar of the app.
   */
  readonly sidebar: BackstageSidebar;

  /**
   * Helpers for the user settings of the app.
   */
  readonly settings: BackstageSettings;

  /**
   * Signs in through the guest option on the sign-in page, and waits for the
   * sign-in page to disappear.
   *
   * @remarks
   *
   * Opens the root page of the app first if no page has been loaded yet.
   */
  signInAsGuest(options?: SignInAsGuestOptions): Promise<void>;
}

async function setStoredValue(
  page: Page,
  key: string,
  value: string | undefined,
) {
  const apply = ({
    storageKey,
    storageValue,
    notify,
  }: {
    storageKey: string;
    storageValue: string | undefined;
    notify: boolean;
  }) => {
    try {
      if (storageValue === undefined) {
        window.localStorage.removeItem(storageKey);
      } else {
        window.localStorage.setItem(storageKey, storageValue);
      }
    } catch {
      // Storage is not available in all frames, for example sandboxed iframes
      return;
    }
    if (notify) {
      // Storage events are only sent to other windows by the browser, so we
      // send one ourselves to make the running app pick up the change.
      window.dispatchEvent(new StorageEvent('storage', { key: storageKey }));
    }
  };

  await page.addInitScript(apply, {
    storageKey: key,
    storageValue: value,
    notify: false,
  });
  if (page.url() !== 'about:blank') {
    await page.evaluate(apply, {
      storageKey: key,
      storageValue: value,
      notify: true,
    });
  }
}

/**
 * Creates helpers for common interactions with a Backstage app, such as signing
 * in, navigating through the sidebar, and switching theme or language.
 *
 * @public
 */
export function createBackstagePage(page: Page): BackstagePage {
  const sidebar: BackstageSidebar = {
    root() {
      return page.getByRole('navigation', { name: 'sidebar nav' });
    },
    item(name) {
      return sidebar.root().getByRole('link', { name, exact: true });
    },
    async navigateTo(name) {
      await sidebar.item(name).click();
    },
  };

  const settings: BackstageSettings = {
    async setTheme(themeId) {
      await setStoredValue(
        page,
        THEME_STORAGE_KEY,
        themeId === 'auto' ? undefined : themeId,
      );
    },
    async setLanguage(language) {
      await setStoredValue(page, LANGUAGE_STORAGE_KEY, language);
    },
  };

  return {
    page,
    sidebar,
    settings,
    async signInAsGuest(options) {
      if (page.url() === 'about:blank') {
        await page.goto('/');
      }
      const button = page.getByRole('button', {
        name: options?.buttonName ?? 'Enter',
        exact: true,
      });
      await button.click();
      await button.waitFor({ state: 'hidden' });
    },
  };
}
