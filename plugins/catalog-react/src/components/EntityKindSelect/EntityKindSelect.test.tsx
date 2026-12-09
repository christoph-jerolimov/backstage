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
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { catalogApiRef } from '../../api';
import { EntityKindFilter } from '../../filters';
import { EntityKindSelect } from './EntityKindSelect';

describe('<EntityKindSelect />', () => {
  const catalogApi = {
    getEntityFacets: jest.fn().mockResolvedValue({
      facets: {
        kind: ['Component', 'Domain', 'Group'].map(value => ({
          value,
          count: 1,
        })),
      },
    } as GetEntityFacetsResponse),
  };

  it('renders the available kinds and updates the kind filter', async () => {
    const updateFilters = jest.fn();
    await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, catalogApi],
          [alertApiRef, mockApis.alert()],
        ]}
      >
        <MockEntityListContextProvider
          value={{
            filters: { kind: new EntityKindFilter('component', 'Component') },
            updateFilters,
          }}
        >
          <EntityKindSelect allowedKinds={['component', 'domain']} />
        </MockEntityListContextProvider>
      </TestApiProvider>,
    );

    expect(screen.getByText('Kind')).toBeInTheDocument();
    const trigger = screen.getByRole('button');
    expect(trigger).toHaveTextContent('Component');

    fireEvent.click(trigger);
    expect(
      await screen.findByRole('option', { name: 'Domain' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'Group' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('option', { name: 'Domain' }));
    expect(updateFilters).toHaveBeenLastCalledWith({
      kind: new EntityKindFilter('domain', 'Domain'),
    });
  });

  it('respects the query parameter and the hidden prop', async () => {
    const updateFilters = jest.fn();
    await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, catalogApi],
          [alertApiRef, mockApis.alert()],
        ]}
      >
        <MockEntityListContextProvider
          value={{ updateFilters, queryParameters: { kind: 'group' } }}
        >
          <EntityKindSelect hidden />
        </MockEntityListContextProvider>
      </TestApiProvider>,
    );

    expect(screen.queryByText('Kind')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(updateFilters).toHaveBeenLastCalledWith({
        kind: new EntityKindFilter('group', 'Group'),
      }),
    );
  });

  it('posts an alert when the kinds cannot be loaded', async () => {
    const alertApi = mockApis.alert();
    await renderInTestApp(
      <TestApiProvider
        apis={[
          [
            catalogApiRef,
            { getEntityFacets: jest.fn().mockRejectedValue(new Error('no')) },
          ],
          [alertApiRef, alertApi],
        ]}
      >
        <MockEntityListContextProvider>
          <EntityKindSelect />
        </MockEntityListContextProvider>
      </TestApiProvider>,
    );

    await alertApi.waitForAlert(alert =>
      alert.message.includes('Failed to load entity kinds'),
    );
    expect(screen.queryByText('Kind')).not.toBeInTheDocument();
  });
});
