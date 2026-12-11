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
  mockApis,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';
import { HomePageWidgetBlueprint } from './HomePageWidgetBlueprint';
import { homePageWidgetDataRef } from '../dataRefs';

describe('HomePageWidgetBlueprint', () => {
  const components = async () => ({
    Content: () => <div>Widget content</div>,
  });

  it('supports plain string titles and descriptions', async () => {
    const extension = HomePageWidgetBlueprint.make({
      name: 'plain',
      params: {
        title: 'Plain title',
        description: 'Plain description',
        components,
      },
    });

    const tester = createExtensionTester(extension);
    const widget = tester.get(homePageWidgetDataRef);
    expect(widget.title).toBe('Plain title');
    expect(widget.description).toBe('Plain description');

    await renderInTestApp(widget.component);
    expect(await screen.findByText('Plain title')).toBeInTheDocument();
    expect(screen.getByText('Widget content')).toBeInTheDocument();
  });

  it('resolves translated titles and descriptions', async () => {
    const ref = createTranslationRef({
      id: 'test-widget',
      messages: {
        title: 'Translated title',
        description: 'Translated description',
      },
    });
    const extension = HomePageWidgetBlueprint.make({
      name: 'translated',
      params: {
        title: ref('title'),
        description: ref('description'),
        components,
      },
    });

    const tester = createExtensionTester(extension, {
      apis: [mockApis.translation()],
    });
    const widget = tester.get(homePageWidgetDataRef);
    expect(widget.title).toBe('Translated title');
    expect(widget.description).toBe('Translated description');

    await renderInTestApp(widget.component);
    expect(await screen.findByText('Translated title')).toBeInTheDocument();
    expect(screen.getByText('Widget content')).toBeInTheDocument();

    expect(() =>
      createExtensionTester(extension).get(homePageWidgetDataRef),
    ).toThrow(
      "Translation API (core.translation) is required to resolve title 'test-widget:title'",
    );
  });
});
