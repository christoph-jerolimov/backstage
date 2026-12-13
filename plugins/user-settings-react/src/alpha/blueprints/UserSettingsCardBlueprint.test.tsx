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
  createExtensionTester,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';
import { UserSettingsCardBlueprint } from './UserSettingsCardBlueprint';

describe('UserSettingsCardBlueprint', () => {
  it('creates a card that attaches to the general settings tab', async () => {
    const extension = UserSettingsCardBlueprint.make({
      name: 'test',
      params: {
        loader: async () => <div>Test card</div>,
      },
    });

    expect(extension).toMatchObject({
      kind: 'user-settings-card',
      name: 'test',
      attachTo: { id: 'sub-page:user-settings/general', input: 'cards' },
    });

    renderInTestApp(createExtensionTester(extension).reactElement());

    expect(await screen.findByText('Test card')).toBeInTheDocument();
  });
});
