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

import { createTranslationRef } from '@backstage/frontend-plugin-api';
import {
  createExtensionTester,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';
import { UserSettingsCardBlueprint } from './UserSettingsCardBlueprint';

const translationRef = createTranslationRef({
  id: 'test',
  messages: { cardTitle: 'Translated title' },
});

const Broken = (): JSX.Element => {
  throw new Error('Broken content');
};

describe('UserSettingsCardBlueprint', () => {
  it('renders the content in a card on the general settings tab', async () => {
    const extension = UserSettingsCardBlueprint.make({
      name: 'test',
      params: {
        title: 'Test title',
        loader: async () => <div>Test content</div>,
      },
    });

    expect(extension).toMatchObject({
      kind: 'user-settings-card',
      name: 'test',
      attachTo: { id: 'sub-page:user-settings/general', input: 'cards' },
    });

    renderInTestApp(createExtensionTester(extension).reactElement());

    expect(await screen.findByText('Test content')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Test title', level: 3 }),
    ).toBeInTheDocument();
  });

  it('supports translated titles and titles from configuration', async () => {
    const extension = UserSettingsCardBlueprint.make({
      name: 'test',
      params: {
        title: translationRef('cardTitle'),
        loader: async () => <div>Test content</div>,
      },
    });

    const translated = renderInTestApp(
      createExtensionTester(extension).reactElement(),
    );
    expect(
      await screen.findByRole('heading', { name: 'Translated title' }),
    ).toBeInTheDocument();
    translated.unmount();

    renderInTestApp(
      createExtensionTester(extension, {
        config: { title: 'Configured title' },
      }).reactElement(),
    );
    expect(
      await screen.findByRole('heading', { name: 'Configured title' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Translated title')).not.toBeInTheDocument();
  });

  it('renders the content without a card when noCard is set', async () => {
    const extension = UserSettingsCardBlueprint.make({
      name: 'test',
      params: {
        title: 'Test title',
        noCard: true,
        loader: async () => <div>Test content</div>,
      },
    });

    renderInTestApp(createExtensionTester(extension).reactElement());

    expect(await screen.findByText('Test content')).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('shows content errors in the card and keeps the title', async () => {
    const extension = UserSettingsCardBlueprint.make({
      name: 'test',
      params: {
        title: 'Test title',
        loader: async () => <Broken />,
      },
    });

    renderInTestApp(createExtensionTester(extension).reactElement());

    expect(await screen.findByText('Broken content')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Test title', level: 3 }),
    ).toBeInTheDocument();
  });

  it('shows content errors when noCard is set', async () => {
    const extension = UserSettingsCardBlueprint.make({
      name: 'test',
      params: {
        noCard: true,
        loader: async () => <Broken />,
      },
    });

    renderInTestApp(createExtensionTester(extension).reactElement());

    expect(await screen.findByText('Broken content')).toBeInTheDocument();
  });
});
