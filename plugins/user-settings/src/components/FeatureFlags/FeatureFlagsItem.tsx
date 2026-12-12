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

import { useId } from 'react';
import { FeatureFlag } from '@backstage/core-plugin-api';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { Flex, Switch, Text, Tooltip, TooltipTrigger } from '@backstage/ui';
import { userSettingsTranslationRef } from '../../translation';
import { TranslationFunction } from '@backstage/core-plugin-api/alpha';
import styles from './FeatureFlags.module.css';

type Props = {
  flag: FeatureFlag;
  enabled: boolean;
  toggleHandler: Function;
};

const getSecondaryText = (
  flag: FeatureFlag,
  t: TranslationFunction<typeof userSettingsTranslationRef.T>,
) => {
  if (flag.description) {
    return flag.description;
  }
  return flag.pluginId
    ? t('featureFlags.flagItem.subtitle.registeredInPlugin', {
        pluginId: flag.pluginId,
      })
    : t('featureFlags.flagItem.subtitle.registeredInApplication');
};

export const FlagItem = ({ flag, enabled, toggleHandler }: Props) => {
  const { t } = useTranslationRef(userSettingsTranslationRef);
  const nameId = useId();
  const descriptionId = useId();

  return (
    <li className={styles.item}>
      <TooltipTrigger>
        <Switch
          name={flag.name}
          isSelected={enabled}
          onChange={() => toggleHandler(flag.name)}
          aria-labelledby={nameId}
          aria-describedby={descriptionId}
        />
        <Tooltip placement="top">
          {enabled
            ? t('featureFlags.flagItem.title.disable')
            : t('featureFlags.flagItem.title.enable')}
        </Tooltip>
      </TooltipTrigger>
      <Flex direction="column" gap="1">
        <Text id={nameId} variant="body-medium" weight="bold">
          {flag.name}
        </Text>
        <Text id={descriptionId} variant="body-small" color="secondary">
          {getSecondaryText(flag, t)}
        </Text>
      </Flex>
    </li>
  );
};
