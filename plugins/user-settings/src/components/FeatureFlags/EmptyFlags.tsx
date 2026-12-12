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

import { CodeSnippet } from '@backstage/core-components';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import {
  ButtonLink,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Text,
} from '@backstage/ui';
import { userSettingsTranslationRef } from '../../translation';

const EXAMPLE = `import { createPlugin } from '@backstage/core-plugin-api';

export default createPlugin({
  id: 'plugin-name',
  featureFlags: [{ name: 'enable-example-feature' }],
});
`;

export const EmptyFlags = () => {
  const { t } = useTranslationRef(userSettingsTranslationRef);

  return (
    <Card>
      <CardHeader>
        <Text as="h2" variant="title-small">
          {t('featureFlags.emptyFlags.title')}
        </Text>
      </CardHeader>
      <CardBody>
        <Flex direction="column" align="start" gap="4">
          <Text as="p" variant="body-medium" color="secondary">
            {t('featureFlags.emptyFlags.description')}
          </Text>
          <Text as="p" variant="body-medium">
            {t('featureFlags.emptyFlags.action.title')}
          </Text>
          {/* There is no Backstage UI equivalent for code snippets yet */}
          <CodeSnippet
            text={EXAMPLE}
            language="typescript"
            showLineNumbers
            highlightedNumbers={[6]}
            customStyle={{ background: 'inherit', fontSize: '115%' }}
          />
          <ButtonLink
            variant="primary"
            href="https://backstage.io/docs/api/utility-apis"
          >
            {t('featureFlags.emptyFlags.action.readMoreButtonTitle')}
          </ButtonLink>
        </Flex>
      </CardBody>
    </Card>
  );
};
