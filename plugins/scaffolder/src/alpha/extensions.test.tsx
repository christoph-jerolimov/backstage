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

import { createExtensionTester } from '@backstage/frontend-test-utils';
import {
  scaffolderEditorSubPage,
  scaffolderTemplatesSubPage,
} from './extensions';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import { rootRouteRef } from '../routes';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import {
  catalogApiRef,
  entityPresentationApiRef,
  entityRouteRef,
  starredEntitiesApiRef,
} from '@backstage/plugin-catalog-react';
import {
  DefaultEntityPresentationApi,
  DefaultStarredEntitiesApi,
} from '@backstage/plugin-catalog';
import { permissionApiRef } from '@backstage/plugin-permission-react';
import { ScaffolderTemplateFilterBlueprint } from '@backstage/plugin-scaffolder-react/alpha';
import { scaffolderApiRef } from '@backstage/plugin-scaffolder-react';
import { formDecoratorsApiRef } from './api/ref';
import { formFieldsApiRef } from './formFieldsApi';

describe('scaffolder extensions', () => {
  describe('sub-page:scaffolder/templates', () => {
    describe('templateFilter', () => {
      it('should not filter anything when omitted', async () => {
        const catalogMock = catalogApiMock({
          entities: [
            {
              apiVersion: 'scaffolder.backstage.io/v1beta3',
              kind: 'Template',
              metadata: { name: 'template-foo' },
              spec: { type: 'service', steps: [] },
            },
            {
              apiVersion: 'scaffolder.backstage.io/v1beta3',
              kind: 'Template',
              metadata: { name: 'template-bar' },
              spec: { type: 'service', steps: [] },
            },
            {
              apiVersion: 'scaffolder.backstage.io/v1beta3',
              kind: 'Template',
              metadata: { name: 'template-baz' },
              spec: { type: 'service', steps: [] },
            },
          ],
        });
        const tester = createExtensionTester(
          Object.assign(
            { namespace: 'scaffolder' },
            scaffolderTemplatesSubPage,
          ),
        );
        await renderInTestApp(
          <TestApiProvider
            apis={[
              [catalogApiRef, catalogMock],
              [
                starredEntitiesApiRef,
                new DefaultStarredEntitiesApi({
                  storageApi: mockApis.storage(),
                }),
              ],
              [permissionApiRef, mockApis.permission()],
            ]}
          >
            {tester.reactElement()}
          </TestApiProvider>,
          {
            mountedRoutes: {
              '/templates/': rootRouteRef,
              '/catalog/:namespace/:kind/:name': entityRouteRef,
            },
          },
        );

        expect(await screen.findByText('template-foo')).toBeInTheDocument();
        expect(await screen.findByText('template-bar')).toBeInTheDocument();
        expect(await screen.findByText('template-baz')).toBeInTheDocument();
      });

      it('should filter templates', async () => {
        const catalogMock = catalogApiMock({
          entities: [
            {
              apiVersion: 'scaffolder.backstage.io/v1beta3',
              kind: 'Template',
              metadata: { name: 'template-foo' },
              spec: { type: 'service', steps: [] },
            },
            {
              apiVersion: 'scaffolder.backstage.io/v1beta3',
              kind: 'Template',
              metadata: { name: 'template-wip', tags: ['wip'] },
              spec: { type: 'service', steps: [] },
            },
          ],
        });
        const tester = createExtensionTester(
          Object.assign(
            { namespace: 'scaffolder' },
            scaffolderTemplatesSubPage,
          ),
          {
            config: {
              templateFilter: {
                $not: {
                  'metadata.tags': { $contains: 'wip' },
                },
              },
            },
          },
        );
        await renderInTestApp(
          <TestApiProvider
            apis={[
              [catalogApiRef, catalogMock],
              [
                starredEntitiesApiRef,
                new DefaultStarredEntitiesApi({
                  storageApi: mockApis.storage(),
                }),
              ],
              [permissionApiRef, mockApis.permission()],
            ]}
          >
            {tester.reactElement()}
          </TestApiProvider>,
          {
            mountedRoutes: {
              '/templates/': rootRouteRef,
              '/catalog/:namespace/:kind/:name': entityRouteRef,
            },
          },
        );

        expect(await screen.findByText('template-foo')).toBeInTheDocument();
        expect(screen.queryByText('template-wip')).not.toBeInTheDocument();
      });

      it.each([0, false, ''])(
        'should reject a primitive value as filter (%j)',
        value => {
          const tester = createExtensionTester(
            Object.assign(
              { namespace: 'scaffolder' },
              scaffolderTemplatesSubPage,
            ),
            {
              config: {
                templateFilter: value as any,
              },
            },
          );
          expect(() => tester.reactElement()).toThrow(/templateFilter/);
        },
      );
    });

    it('combines configured and viewer-aware template filters', async () => {
      const catalogMock = catalogApiMock({
        entities: [
          {
            apiVersion: 'scaffolder.backstage.io/v1beta3',
            kind: 'Template',
            metadata: { name: 'template-visible' },
            spec: { type: 'service', steps: [] },
          },
          {
            apiVersion: 'scaffolder.backstage.io/v1beta3',
            kind: 'Template',
            metadata: { name: 'template-hidden' },
            spec: { type: 'service', steps: [] },
          },
          {
            apiVersion: 'scaffolder.backstage.io/v1beta3',
            kind: 'Template',
            metadata: { name: 'template-wip', tags: ['wip'] },
            spec: { type: 'service', steps: [] },
          },
        ],
      });
      const viewerFilter = ScaffolderTemplateFilterBlueprint.make({
        name: 'test',
        params: {
          useTemplateFilter: () => template =>
            template.metadata.name !== 'template-hidden',
        },
      });
      const tester = createExtensionTester(
        Object.assign({ namespace: 'scaffolder' }, scaffolderTemplatesSubPage),
        {
          config: {
            templateFilter: {
              $not: {
                'metadata.tags': { $contains: 'wip' },
              },
            },
          },
        },
      ).add(viewerFilter);

      await renderInTestApp(
        <TestApiProvider
          apis={[
            [catalogApiRef, catalogMock],
            [
              starredEntitiesApiRef,
              new DefaultStarredEntitiesApi({
                storageApi: mockApis.storage(),
              }),
            ],
            [permissionApiRef, mockApis.permission()],
          ]}
        >
          {tester.reactElement()}
        </TestApiProvider>,
        {
          mountedRoutes: {
            '/templates/': rootRouteRef,
            '/catalog/:namespace/:kind/:name': entityRouteRef,
          },
        },
      );

      expect(await screen.findByText('template-visible')).toBeInTheDocument();
      expect(screen.queryByText('template-hidden')).not.toBeInTheDocument();
      expect(screen.queryByText('template-wip')).not.toBeInTheDocument();
    });

    it.each([
      [undefined, true],
      [false, true],
      [true, false],
    ])(
      'renders the template form with the configured theme (enableBackstageUi: %j)',
      async (enableBackstageUi, expectMui) => {
        const tester = createExtensionTester(
          Object.assign(
            { namespace: 'scaffolder' },
            scaffolderTemplatesSubPage,
          ),
          {
            config:
              enableBackstageUi === undefined ? {} : { enableBackstageUi },
          },
        );

        await renderInTestApp(
          <TestApiProvider
            apis={[
              [catalogApiRef, catalogApiMock()],
              [permissionApiRef, mockApis.permission()],
              [formDecoratorsApiRef, { getFormDecorators: async () => [] }],
              [
                scaffolderApiRef,
                {
                  getTemplateParameterSchema: async () => ({
                    title: 'Test template',
                    steps: [
                      {
                        title: 'Step 1',
                        schema: {
                          properties: {
                            name: { type: 'string', title: 'Name' },
                          },
                        },
                      },
                    ],
                  }),
                },
              ],
            ]}
          >
            {tester.reactElement()}
          </TestApiProvider>,
          {
            routeEntries: ['/default/test'],
            mountedRoutes: {
              '/templates/': rootRouteRef,
              '/catalog/:namespace/:kind/:name': entityRouteRef,
            },
          },
        );

        const input = await screen.findByRole('textbox', { name: /Name/ });
        expect(input.closest('[class*="MuiTextField"]') !== null).toBe(
          expectMui,
        );
      },
    );
  });

  describe('sub-page:scaffolder/editor', () => {
    it.each([
      [undefined, true],
      [false, true],
      [true, false],
    ])(
      'renders the form preview with the configured theme (enableBackstageUi: %j)',
      async (enableBackstageUi, expectMui) => {
        const tester = createExtensionTester(
          Object.assign({ namespace: 'scaffolder' }, scaffolderEditorSubPage),
          {
            config:
              enableBackstageUi === undefined ? {} : { enableBackstageUi },
          },
        );

        await renderInTestApp(
          <TestApiProvider
            apis={[
              [catalogApiRef, catalogApiMock()],
              [permissionApiRef, mockApis.permission()],
              [formFieldsApiRef, { loadFormFields: async () => [] }],
              [
                entityPresentationApiRef,
                DefaultEntityPresentationApi.create({
                  catalogApi: catalogApiMock(),
                }),
              ],
              [formDecoratorsApiRef, { getFormDecorators: async () => [] }],
              [scaffolderApiRef, {}],
            ]}
          >
            {tester.reactElement()}
          </TestApiProvider>,
          {
            routeEntries: ['/template-form'],
            mountedRoutes: {
              '/edit/': rootRouteRef,
              '/catalog/:namespace/:kind/:name': entityRouteRef,
            },
          },
        );

        const input = await screen.findByRole('textbox', { name: /Name/ });
        expect(input.closest('[class*="MuiTextField"]') !== null).toBe(
          expectMui,
        );
      },
    );
  });
});
