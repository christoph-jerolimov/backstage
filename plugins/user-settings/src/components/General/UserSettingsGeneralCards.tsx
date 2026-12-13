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

import { Fragment } from 'react';
import { Grid } from '@backstage/ui';

/**
 * The layout of the general settings tab in the new frontend system, where
 * all cards are provided by extensions.
 */
export const UserSettingsGeneralCards = (props: { cards: JSX.Element[] }) => {
  return (
    // The cards are direct children of the grid, so that each one fills the
    // height of its grid cell
    <Grid.Root columns={{ initial: '1', md: '2' }} gap="6">
      {props.cards.map((card, index) => (
        <Fragment key={index}>{card}</Fragment>
      ))}
    </Grid.Root>
  );
};
