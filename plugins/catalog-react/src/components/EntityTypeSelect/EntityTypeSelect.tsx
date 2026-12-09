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

import { useEffect } from 'react';
import {
  alertApiRef,
  useApi,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';
import { Box, Select } from '@backstage/ui';
import { useEntityTypeFilter } from '../../hooks/useEntityTypeFilter';
import { catalogReactTranslationRef } from '../../translation';

const ALL_TYPES = 'all';

/**
 * Props for {@link EntityTypeSelect}.
 *
 * @alpha
 */
export interface EntityTypeSelectProps {
  /**
   * The type that is selected when the component is first rendered.
   */
  initialFilter?: string;
  /**
   * Applies the type filter without rendering the dropdown.
   */
  hidden?: boolean;
}

/**
 * A Backstage UI dropdown for filtering the entity list by `spec.type`.
 *
 * @remarks
 *
 * The available types depend on the selected kind. The dropdown is not
 * rendered when the selected kind has no types. Must be rendered within an
 * `EntityListProvider`.
 *
 * @alpha
 */
export function EntityTypeSelect(props: EntityTypeSelectProps) {
  const { hidden, initialFilter } = props;
  const { t } = useTranslationRef(catalogReactTranslationRef);
  const alertApi = useApi(alertApiRef);
  const { error, availableTypes, selectedTypes, setSelectedTypes } =
    useEntityTypeFilter();

  useEffect(() => {
    if (initialFilter) {
      setSelectedTypes([initialFilter]);
    }
  }, [initialFilter, setSelectedTypes]);

  useEffect(() => {
    if (error) {
      alertApi.post({
        message: t('entityTypePicker.errorMessage'),
        severity: 'error',
      });
    }
  }, [error, alertApi, t]);

  if (error || hidden || availableTypes.length === 0) {
    return null;
  }

  const sortedTypes = [...availableTypes].sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase()),
  );

  const options = [
    { value: ALL_TYPES, label: t('entityTypePicker.optionAllTitle') },
    ...sortedTypes.map(type => ({ value: type, label: type })),
  ];

  return (
    <Box py="2">
      <Select
        label={t('entityTypePicker.title')}
        options={options}
        value={selectedTypes[0] ?? ALL_TYPES}
        onChange={key => {
          if (key !== null) {
            setSelectedTypes(key === ALL_TYPES ? [] : [String(key)]);
          }
        }}
      />
    </Box>
  );
}
