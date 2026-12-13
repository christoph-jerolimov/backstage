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

import { renderInTestApp } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import { UserSettingsCard } from './UserSettingsCard';

describe('<UserSettingsCard />', () => {
  it('renders the title, description, actions and content', async () => {
    await renderInTestApp(
      <UserSettingsCard
        title="Notifications"
        description="Choose how you get notified"
        headerActions={<button>Reset</button>}
        footerActions={<button>Save</button>}
      >
        <div>Body content</div>
      </UserSettingsCard>,
    );

    expect(
      screen.getByRole('heading', { name: 'Notifications', level: 3 }),
    ).toBeInTheDocument();
    expect(screen.getByText('Choose how you get notified')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(screen.getByText('Body content')).toBeInTheDocument();
  });

  it('renders only the content when no title or actions are provided', async () => {
    await renderInTestApp(
      <UserSettingsCard>
        <div>Body content</div>
      </UserSettingsCard>,
    );

    expect(screen.getByText('Body content')).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders the header when only header actions are provided', async () => {
    await renderInTestApp(
      <UserSettingsCard headerActions={<button>Reset</button>}>
        <div>Body content</div>
      </UserSettingsCard>,
    );

    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});
