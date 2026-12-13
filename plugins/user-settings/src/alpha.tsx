/*
 * Copyright 2023 The Backstage Authors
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
import {
  coreExtensionData,
  createExtensionInput,
  createFrontendPlugin,
  PageBlueprint,
  SubPageBlueprint,
} from '@backstage/frontend-plugin-api';
import { UserSettingsCardBlueprint } from '@backstage/plugin-user-settings-react/alpha';
import SettingsIcon from '@material-ui/icons/Settings';
import { settingsRouteRef } from './plugin';

import { userSettingsTranslationRef as _userSettingsTranslationRef } from './translation';

/**
 * @alpha
 * @deprecated Import from `@backstage/plugin-user-settings` instead.
 */
export const userSettingsTranslationRef = _userSettingsTranslationRef;

const userSettingsPage = PageBlueprint.make({
  params: {
    path: '/settings',
    routeRef: settingsRouteRef,
    title: 'Settings',
    icon: <SettingsIcon fontSize="inherit" />,
  },
});

const generalSettingsPage = SubPageBlueprint.makeWithOverrides({
  name: 'general',
  inputs: {
    cards: createExtensionInput([coreExtensionData.reactElement]),
  },
  factory(originalFactory, { inputs }) {
    return originalFactory({
      path: 'general',
      title: _userSettingsTranslationRef(
        'defaultSettingsPage.tabsTitle.general',
      ),
      loader: async () => {
        const [m, { Content }] = await Promise.all([
          import('./components/General/UserSettingsGeneralCards'),
          import('@backstage/core-components'),
        ]);
        return (
          <Content>
            <m.UserSettingsGeneralCards
              cards={inputs.cards.map(card =>
                card.get(coreExtensionData.reactElement),
              )}
            />
          </Content>
        );
      },
    });
  },
});

const profileSettingsCard = UserSettingsCardBlueprint.make({
  name: 'profile',
  params: {
    title: _userSettingsTranslationRef('profileCard.title'),
    loader: () =>
      import('./components/General/UserSettingsProfileCard').then(m => (
        <m.UserSettingsProfileCardContent />
      )),
  },
});

const appearanceSettingsCard = UserSettingsCardBlueprint.make({
  name: 'appearance',
  params: {
    title: _userSettingsTranslationRef('appearanceCard.title'),
    loader: () =>
      import('./components/General/UserSettingsAppearanceCard').then(m => (
        <m.UserSettingsAppearanceCardContent />
      )),
  },
});

const identitySettingsCard = UserSettingsCardBlueprint.make({
  name: 'identity',
  params: {
    title: _userSettingsTranslationRef('identityCard.title'),
    loader: () =>
      import('./components/General/UserSettingsIdentityCard').then(m => (
        <m.UserSettingsIdentityCardContent />
      )),
  },
});

const authProvidersSettingsPage = SubPageBlueprint.makeWithOverrides({
  name: 'auth-providers',
  inputs: {
    providerSettings: createExtensionInput([coreExtensionData.reactElement], {
      singleton: true,
      optional: true,
    }),
  },
  factory(originalFactory, { inputs }) {
    return originalFactory({
      path: 'auth-providers',
      title: 'Authentication Providers',
      loader: async () => {
        const [m, { Content }] = await Promise.all([
          import('./components/AuthProviders'),
          import('@backstage/core-components'),
        ]);
        return (
          <Content>
            <m.UserSettingsAuthProviders
              providerSettings={inputs.providerSettings?.get(
                coreExtensionData.reactElement,
              )}
            />
          </Content>
        );
      },
    });
  },
});

const featureFlagsSettingsPage = SubPageBlueprint.make({
  name: 'feature-flags',
  params: {
    path: 'feature-flags',
    title: 'Feature Flags',
    loader: async () => {
      const [m, { Content }] = await Promise.all([
        import('./components/FeatureFlags'),
        import('@backstage/core-components'),
      ]);
      return (
        <Content>
          <m.UserSettingsFeatureFlags />
        </Content>
      );
    },
  },
});

/**
 * @alpha
 */
export default createFrontendPlugin({
  pluginId: 'user-settings',
  title: 'Settings',
  icon: <SettingsIcon fontSize="inherit" />,
  info: { packageJson: () => import('../package.json') },
  extensions: [
    userSettingsPage,
    generalSettingsPage,
    profileSettingsCard,
    appearanceSettingsCard,
    identitySettingsCard,
    authProvidersSettingsPage,
    featureFlagsSettingsPage,
  ],
  routes: {
    root: settingsRouteRef,
  },
});
