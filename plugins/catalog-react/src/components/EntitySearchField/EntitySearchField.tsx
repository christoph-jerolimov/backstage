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

import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { SearchField } from '@backstage/ui';
import { useEntityTextFilter } from '../EntitySearchBar/useEntityTextFilter';
import { catalogReactTranslationRef } from '../../translation';

/**
 * Props for {@link EntitySearchField}.
 *
 * @alpha
 */
export interface EntitySearchFieldProps {
  /**
   * An optional visible label for the field. Without a label, the field uses
   * its placeholder as accessible name.
   */
  label?: string;
  /**
   * Overrides the default placeholder text.
   */
  placeholder?: string;
}

/**
 * A Backstage UI search field for filtering the entity list by text.
 *
 * @remarks
 *
 * Typing updates the entity list after a short delay. Must be rendered within
 * an `EntityListProvider`.
 *
 * @alpha
 */
export function EntitySearchField(props: EntitySearchFieldProps) {
  const { t } = useTranslationRef(catalogReactTranslationRef);
  const { search, setSearch } = useEntityTextFilter();
  const placeholder = props.placeholder ?? t('entitySearchBar.placeholder');

  return (
    <SearchField
      label={props.label}
      aria-label={props.label ? undefined : placeholder}
      placeholder={placeholder}
      autoComplete="off"
      value={search}
      onChange={setSearch}
    />
  );
}
