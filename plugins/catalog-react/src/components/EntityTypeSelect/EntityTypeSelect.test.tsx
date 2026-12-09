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

import { GetEntityFacetsResponse } from '@backstage/catalog-client';
import { alertApiRef } from '@backstage/core-plugin-api';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { mockApis } from '@backstage/frontend-test-utils';
import { MockEntityListContextProvider } from '@backstage/plugin-catalog-react/testUtils';
import { fireEvent, screen } from '@testing-library/react';
import { catalogApiRef } from '../../api';
import { DefaultEntityFilters } from '../../hooks';
import { EntityKindFilter, EntityTypeFilter } from '../../filters';
import { EntityTypeSelect } from './EntityTypeSelect';

const catalogApi = {
  getEntityFacets: jest.fn().mockResolvedValue({
    facets: {
      'spec.type': ['service', 'website', 'library'].map(value => ({
        value,
        count: 1,
      })),
    },
  } as GetEntityFacetsResponse),
};

const filters: DefaultEntityFilters = {
  kind: new EntityKindFilter('component', 'Component'),
};

const apis = [
  [catalogApiRef, catalogApi],
  [alertApiRef, mockApis.alert()],
] as const;

describe('<EntityTypeSelect />', () => {
  it('renders the available types and updates the type filter', async () => {
    const updateFilters = jest.fn();
    await renderInTestApp(
      <TestApiProvider apis={apis}>
        <MockEntityListContextProvider
          value={{
            filters,
            updateFilters,
          }}
        >
          <EntityTypeSelect />
        </MockEntityListContextProvider>
      </TestApiProvider>,
    );

    const trigger = await screen.findByRole('button');
    expect(screen.getByText('Type')).toBeInTheDocument();
    expect(trigger).toHaveTextContent('all');

    fireEvent.click(trigger);
    expect(
      screen.getAllByRole('option').map(option => option.textContent),
    ).toEqual(['all', 'library', 'service', 'website']);

    fireEvent.click(screen.getByRole('option', { name: 'service' }));
    expect(updateFilters).toHaveBeenLastCalledWith({
      type: new EntityTypeFilter(['service']),
    });

    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(await screen.findByRole('option', { name: 'all' }));
    expect(updateFilters).toHaveBeenLastCalledWith({ type: undefined });
  });

  it('applies the query parameter and the initial filter', async () => {
    const updateFilters = jest.fn();
    const { unmount } = await renderInTestApp(
      <TestApiProvider apis={apis}>
        <MockEntityListContextProvider
          value={{
            filters,
            queryParameters: { type: 'website' },
            updateFilters,
          }}
        >
          <EntityTypeSelect />
        </MockEntityListContextProvider>
      </TestApiProvider>,
    );

    expect(await screen.findByRole('button')).toHaveTextContent('website');
    expect(updateFilters).toHaveBeenLastCalledWith({
      type: new EntityTypeFilter(['website']),
    });
    unmount();

    await renderInTestApp(
      <TestApiProvider apis={apis}>
        <MockEntityListContextProvider
          value={{
            filters,
            updateFilters,
          }}
        >
          <EntityTypeSelect initialFilter="library" hidden />
        </MockEntityListContextProvider>
      </TestApiProvider>,
    );

    expect(screen.queryByText('Type')).not.toBeInTheDocument();
    expect(updateFilters).toHaveBeenLastCalledWith({
      type: new EntityTypeFilter(['library']),
    });
  });
});
