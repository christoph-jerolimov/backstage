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

import { Suspense } from 'react';
import {
  ExtensionBoundary,
  TranslationRefTuple,
  coreExtensionData,
  createExtensionBlueprint,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';
import { z } from 'zod/v4';
import { UserSettingsCard } from '../../components/UserSettingsCard';

function TranslatedText(props: { text: TranslationRefTuple<undefined> }) {
  const { t } = useTranslationRef(props.text.ref);
  return <>{(t as (key: string) => string)(props.text.key)}</>;
}

function renderText(text: string | TranslationRefTuple<undefined> | undefined) {
  if (typeof text !== 'object') {
    return text;
  }
  return (
    <Suspense fallback={null}>
      <TranslatedText text={text} />
    </Suspense>
  );
}

/**
 * A blueprint for creating cards for the general tab of the user settings
 * page.
 *
 * @remarks
 *
 * The content is rendered inside a `UserSettingsCard` with the given title and
 * description, unless `noCard` is set. Errors thrown while rendering the content are caught
 * and shown in place of the content, so that the card and its title stay
 * visible.
 *
 * @alpha
 * @example
 * ```tsx
 * const myCard = UserSettingsCardBlueprint.make({
 *   name: 'my-settings',
 *   params: {
 *     title: 'My Settings',
 *     loader: () => import('./MySettings').then(m => <m.MySettings />),
 *   },
 * });
 * ```
 */
export const UserSettingsCardBlueprint = createExtensionBlueprint({
  kind: 'user-settings-card',
  attachTo: { id: 'sub-page:user-settings/general', input: 'cards' },
  output: [coreExtensionData.reactElement],
  configSchema: {
    title: z.string().optional(),
    description: z.string().optional(),
  },
  *factory(
    params: {
      /**
       * The title shown in the card header. Not used if `noCard` is set.
       */
      title?: string | TranslationRefTuple<undefined>;
      /**
       * A description shown below the title in the card header. Not used if
       * `noCard` is set.
       */
      description?: string | TranslationRefTuple<undefined>;
      /**
       * Set to `true` to render the content directly instead of inside a
       * `UserSettingsCard`. Defaults to `false`.
       */
      noCard?: boolean;
      /**
       * A function that returns a promise resolving to the content to render.
       */
      loader: () => Promise<JSX.Element>;
    },
    { node, config },
  ) {
    const content = ExtensionBoundary.lazy(node, params.loader);

    if (params.noCard) {
      yield coreExtensionData.reactElement(content);
      return;
    }

    yield coreExtensionData.reactElement(
      <UserSettingsCard
        title={renderText(config.title ?? params.title)}
        description={renderText(config.description ?? params.description)}
      >
        {content}
      </UserSettingsCard>,
    );
  },
});
