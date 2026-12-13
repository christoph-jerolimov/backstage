# @backstage/plugin-user-settings-react

A web library for extending the settings page of the [user settings plugin](../user-settings).

## Installation

Install the package in your plugin:

```bash
yarn --cwd plugins/<your-plugin> add @backstage/plugin-user-settings-react
```

## Adding a card to the general settings tab

In the new frontend system, use `UserSettingsCardBlueprint` to add a card to the **General** tab of the settings page:

```tsx title="plugins/my-plugin/src/alpha.tsx"
import { createFrontendPlugin } from '@backstage/frontend-plugin-api';
import { UserSettingsCardBlueprint } from '@backstage/plugin-user-settings-react/alpha';

const mySettingsCard = UserSettingsCardBlueprint.make({
  name: 'my-settings',
  params: {
    loader: () =>
      import('./components/MySettingsCard').then(m => <m.MySettingsCard />),
  },
});

export default createFrontendPlugin({
  pluginId: 'my-plugin',
  extensions: [mySettingsCard],
});
```

The cards appear after the built-in cards.

## Building a settings card

Use `UserSettingsCard` to build the card. It shows the title as a headline in the card header:

```tsx title="plugins/my-plugin/src/components/MySettingsCard.tsx"
import { UserSettingsCard } from '@backstage/plugin-user-settings-react';

export const MySettingsCard = () => (
  <UserSettingsCard title="My Settings">{/* Your settings */}</UserSettingsCard>
);
```

`UserSettingsCard` also accepts `headerActions` and `footerActions` for content that you want to show next to the title or in the card footer.
