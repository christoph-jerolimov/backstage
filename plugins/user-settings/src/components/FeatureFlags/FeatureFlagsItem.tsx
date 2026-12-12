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

import { FeatureFlag } from '@backstage/core-plugin-api';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { ListRow, Switch, Tooltip, TooltipTrigger } from '@backstage/ui';
import { userSettingsTranslationRef } from '../../translation';
import { TranslationFunction } from '@backstage/core-plugin-api/alpha';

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

  return (
    <ListRow
      id={flag.name}
      textValue={flag.name}
      description={getSecondaryText(flag, t)}
      onAction={() => toggleHandler(flag.name)}
      customActions={
        <TooltipTrigger>
          <Switch
            name={flag.name}
            aria-label={flag.name}
            isSelected={enabled}
            onChange={() => toggleHandler(flag.name)}
          />
          <Tooltip placement="top">
            {enabled
              ? t('featureFlags.flagItem.title.disable')
              : t('featureFlags.flagItem.title.enable')}
          </Tooltip>
        </TooltipTrigger>
      }
    >
      {flag.name}
    </ListRow>
  );
};
