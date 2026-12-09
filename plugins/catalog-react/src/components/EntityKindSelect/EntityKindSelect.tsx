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
import { filterKinds } from '../EntityKindPicker/kindFilterUtils';
import { useEntityKindFilter } from '../EntityKindPicker/useEntityKindFilter';
import { catalogReactTranslationRef } from '../../translation';

/**
 * Props for {@link EntityKindSelect}.
 *
 * @alpha
 */
export interface EntityKindSelectProps {
  /**
   * Entity kinds to show in the dropdown. By default, all kinds are fetched
   * from the catalog and displayed.
   */
  allowedKinds?: string[];
  /**
   * The kind that is selected when neither the URL nor another filter
   * component selects one. Defaults to `component`.
   */
  initialFilter?: string;
  /**
   * Applies the kind filter without rendering the dropdown.
   */
  hidden?: boolean;
}

/**
 * A Backstage UI dropdown for filtering the entity list by kind.
 *
 * @remarks
 *
 * Must be rendered within an `EntityListProvider`.
 *
 * @alpha
 */
export function EntityKindSelect(props: EntityKindSelectProps) {
  const { allowedKinds, hidden, initialFilter = 'component' } = props;
  const { t } = useTranslationRef(catalogReactTranslationRef);
  const alertApi = useApi(alertApiRef);

  const { error, allKinds, selectedKind, setSelectedKind } =
    useEntityKindFilter({ initialFilter });

  useEffect(() => {
    if (error) {
      alertApi.post({
        message: t('entityKindPicker.errorMessage'),
        severity: 'error',
      });
    }
  }, [error, alertApi, t]);

  if (error || hidden) {
    return null;
  }

  const options = [
    ...filterKinds(allKinds, allowedKinds, selectedKind).entries(),
  ].map(([value, label]) => ({ value, label }));

  return (
    <Box py="2">
      <Select
        label={t('entityKindPicker.title')}
        options={options}
        value={selectedKind.toLowerCase()}
        onChange={key => {
          if (key !== null) {
            setSelectedKind(String(key));
          }
        }}
      />
    </Box>
  );
}
