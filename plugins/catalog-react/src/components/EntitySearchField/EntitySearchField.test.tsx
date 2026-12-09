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
import { MockEntityListContextProvider } from '@backstage/plugin-catalog-react/testUtils';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { EntityTextFilter } from '../../filters';
import { EntitySearchField } from './EntitySearchField';

describe('<EntitySearchField />', () => {
  it('shows the query parameter value and updates the text filter', async () => {
    const updateFilters = jest.fn();
    await renderInTestApp(
      <MockEntityListContextProvider
        value={{ updateFilters, queryParameters: { text: 'hello' } }}
      >
        <EntitySearchField />
      </MockEntityListContextProvider>,
    );

    const input = screen.getByRole('searchbox', { name: 'Search' });
    expect(input).toHaveValue('hello');
    expect(input).toHaveAttribute('placeholder', 'Search');

    fireEvent.change(input, { target: { value: 'world' } });
    await waitFor(() =>
      expect(updateFilters).toHaveBeenLastCalledWith({
        text: new EntityTextFilter('world'),
      }),
    );

    fireEvent.change(input, { target: { value: '' } });
    await waitFor(() =>
      expect(updateFilters).toHaveBeenLastCalledWith({ text: undefined }),
    );
  });
});
