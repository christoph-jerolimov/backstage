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

import { CSSProperties, ReactNode } from 'react';
import {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Flex,
  Text,
} from '@backstage/ui';

const rootStyle: CSSProperties = { height: '100%' };
const headingStyle: CSSProperties = { minWidth: 0, overflow: 'hidden' };
const footerStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
};

/**
 * Props for {@link UserSettingsCard}.
 *
 * @public
 */
export interface UserSettingsCardProps {
  /** The headline shown in the card header. */
  title?: ReactNode;
  /** A description shown below the title in the card header. */
  description?: ReactNode;
  /** Actions shown next to the title in the card header. */
  headerActions?: ReactNode;
  /** Actions shown in the card footer. */
  footerActions?: ReactNode;
  /** The content of the card. */
  children?: ReactNode;
  className?: string;
}

/**
 * A card for the user settings page, with a title in the header and the
 * settings as content. An optional description is shown below the title.
 *
 * @public
 */
export function UserSettingsCard(props: UserSettingsCardProps) {
  const {
    title,
    description,
    headerActions,
    footerActions,
    children,
    className,
  } = props;

  return (
    <Card className={className} style={rootStyle}>
      {(title || description) && (
        <CardHeader>
          <Flex justify="between" align="center">
            <Flex direction="column" gap="1" style={headingStyle}>
              {title && (
                <Text as="h3" variant="title-x-small" weight="bold">
                  {title}
                </Text>
              )}
              {description && (
                <Text as="p" variant="body-medium" color="secondary">
                  {description}
                </Text>
              )}
            </Flex>
            {headerActions && (
              <Flex align="center" gap="1">
                {headerActions}
              </Flex>
            )}
          </Flex>
        </CardHeader>
      )}
      <CardBody>{children}</CardBody>
      {footerActions && (
        <CardFooter style={footerStyle}>{footerActions}</CardFooter>
      )}
    </Card>
  );
}
