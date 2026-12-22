/*
 * Copyright 2020 The Backstage Authors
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

import { test, expect } from '@backstage/e2e-test-utils/playwright';

test('App should render the welcome page', async ({ backstage }) => {
  await backstage.signInAsGuest();

  // Verify the sidebar navigation is visible after sign-in
  await expect(backstage.sidebar.item('Catalog')).toBeVisible();
  await expect(backstage.sidebar.item('APIs')).toBeVisible();
});

test('App should navigate through the sidebar', async ({ backstage, page }) => {
  await backstage.signInAsGuest();

  await backstage.sidebar.navigateTo('APIs');
  await expect(page).toHaveURL(/\/api-docs/);

  await backstage.sidebar.navigateTo('Catalog');
  await expect(page).toHaveURL(/\/catalog/);
});

test('App should switch theme', async ({ backstage, page }) => {
  const body = page.locator('body');

  // Selected before the app is loaded
  await backstage.settings.setTheme('dark');
  await backstage.signInAsGuest();
  await expect(body).toHaveAttribute('data-theme-mode', 'dark');

  // Selected while the app is running
  await backstage.settings.setTheme('light');
  await expect(body).toHaveAttribute('data-theme-mode', 'light');

  // Kept when the page is loaded again
  await page.reload();
  await expect(backstage.sidebar.item('Catalog')).toBeVisible();
  await expect(body).toHaveAttribute('data-theme-mode', 'light');
});
