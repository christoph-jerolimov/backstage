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
    title: 'My Settings',
    loader: () => import('./components/MySettings').then(m => <m.MySettings />),
  },
});

export default createFrontendPlugin({
  pluginId: 'my-plugin',
  extensions: [mySettingsCard],
});
```

The blueprint renders your content inside a card with the given title. The cards appear after the built-in cards.

The blueprint accepts the following params:

| Param         | Description                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------- |
| `loader`      | Loads the content to render.                                                                                          |
| `title`       | The title shown in the card header. Either a string or a message selected from a translation ref.                     |
| `description` | A description shown below the title in the card header. Either a string or a message selected from a translation ref. |
| `noCard`      | Set to `true` to render the content directly, without a surrounding card. The default value is `false`.               |

To translate the title or description, select a message from your translation ref:

```tsx
const mySettingsCard = UserSettingsCardBlueprint.make({
  name: 'my-settings',
  params: {
    title: myPluginTranslationRef('settingsCard.title'),
    description: myPluginTranslationRef('settingsCard.description'),
    loader: () => import('./components/MySettings').then(m => <m.MySettings />),
  },
});
```

Integrators can override the title and description in `app-config.yaml`:

```yaml title="app-config.yaml"
app:
  extensions:
    - user-settings-card:my-plugin/my-settings:
        config:
          title: Custom Title
          description: Custom description
```

If your content fails to render, the error is shown in place of the content. The card and its title stay visible, and the rest of the settings page keeps working. This also applies when you set `noCard`.

## Building a custom settings card

If you set `noCard`, or build settings content outside the **General** tab, use `UserSettingsCard` to render a card that matches the other cards on the settings page. It shows the title as a headline in the card header, with an optional description below it:

```tsx title="plugins/my-plugin/src/components/MySettingsCard.tsx"
import { UserSettingsCard } from '@backstage/plugin-user-settings-react';

export const MySettingsCard = () => (
  <UserSettingsCard title="My Settings" description="Settings for my plugin">
    {/* Your settings */}
  </UserSettingsCard>
);
```

`UserSettingsCard` also accepts `headerActions` and `footerActions` for content that you want to show next to the title or in the card footer.
