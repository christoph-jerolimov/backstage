/*
 * Copyright 2020 The Backstage Authors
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

import { useCallback, useState } from 'react';
import { EmptyFlags } from './EmptyFlags';
import { FlagItem } from './FeatureFlagsItem';
import {
  FeatureFlag,
  FeatureFlagsApi,
  featureFlagsApiRef,
  FeatureFlagState,
  useApi,
} from '@backstage/core-plugin-api';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import {
  Card,
  CardBody,
  CardHeader,
  Flex,
  SearchField,
  Text,
} from '@backstage/ui';
import { userSettingsTranslationRef } from '../../translation';
import styles from './FeatureFlags.module.css';

export const sortFlags = (
  flags: FeatureFlag[],
  featureFlagsApi: FeatureFlagsApi,
): FeatureFlag[] => {
  const activeFlags = flags.filter(flag => featureFlagsApi.isActive(flag.name));
  const idleFlags = flags.filter(flag => !featureFlagsApi.isActive(flag.name));
  return [...activeFlags, ...idleFlags];
};

/** @public */
export const UserSettingsFeatureFlags = () => {
  const featureFlagsApi = useApi(featureFlagsApiRef);

  const initialFeatureFlags = featureFlagsApi.getRegisteredFlags();
  const initialFeatureFlagsSorted = sortFlags(
    initialFeatureFlags,
    featureFlagsApi,
  );
  const [featureFlags] = useState(initialFeatureFlagsSorted);

  const initialFlagState = Object.fromEntries(
    featureFlags.map(({ name }) => [name, featureFlagsApi.isActive(name)]),
  );

  const [state, setState] = useState<Record<string, boolean>>(initialFlagState);
  const [filterInput, setFilterInput] = useState<string>('');
  const { t } = useTranslationRef(userSettingsTranslationRef);

  const toggleFlag = useCallback(
    (flagName: string) => {
      const newState = featureFlagsApi.isActive(flagName)
        ? FeatureFlagState.None
        : FeatureFlagState.Active;

      featureFlagsApi.save({
        states: { [flagName]: newState },
        merge: true,
      });

      setState(prevState => ({
        ...prevState,
        [flagName]: newState === FeatureFlagState.Active,
      }));
    },
    [featureFlagsApi],
  );

  if (!featureFlags.length) {
    return <EmptyFlags />;
  }

  const filteredFeatureFlags = featureFlags.filter(featureFlag => {
    const featureFlagName = featureFlag.name.toLowerCase();
    return featureFlagName.includes(filterInput.toLowerCase());
  });

  return (
    <Card>
      <CardHeader>
        <Flex justify="between" align="center" gap="4">
          <Flex direction="column" gap="1">
            <Text as="h2" variant="title-small">
              {t('featureFlags.title')}
            </Text>
            <Text as="p" variant="body-medium" color="secondary">
              {t('featureFlags.description')}
            </Text>
          </Flex>
          {featureFlags.length >= 10 && (
            <div className={styles.filter}>
              <SearchField
                aria-label={t('featureFlags.filterTitle')}
                placeholder={t('featureFlags.filterTitle')}
                value={filterInput}
                onChange={setFilterInput}
              />
            </div>
          )}
        </Flex>
      </CardHeader>
      <CardBody>
        <ul className={styles.list}>
          {filteredFeatureFlags.map(featureFlag => (
            <FlagItem
              key={featureFlag.name}
              flag={featureFlag}
              enabled={Boolean(state[featureFlag.name])}
              toggleHandler={toggleFlag}
            />
          ))}
        </ul>
      </CardBody>
    </Card>
  );
};
