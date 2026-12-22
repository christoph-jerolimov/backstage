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
  test as base,
  PlaywrightTestArgs,
  PlaywrightTestOptions,
  PlaywrightWorkerArgs,
  PlaywrightWorkerOptions,
  TestType,
} from '@playwright/test';
import { BackstagePage, createBackstagePage } from './BackstagePage';

/**
 * The fixtures that are added to the Playwright `test` function exported by
 * this package.
 *
 * @public
 */
export interface BackstageFixtures {
  /**
   * Helpers for common interactions with the Backstage app in the test page.
   */
  backstage: BackstagePage;
}

/**
 * The Playwright `test` function, extended with a `backstage` fixture.
 *
 * @public
 */
export const test: TestType<
  PlaywrightTestArgs & PlaywrightTestOptions & BackstageFixtures,
  PlaywrightWorkerArgs & PlaywrightWorkerOptions
> = base.extend<BackstageFixtures>({
  backstage: async ({ page }, use) => {
    await use(createBackstagePage(page));
  },
});

export { expect } from '@playwright/test';
