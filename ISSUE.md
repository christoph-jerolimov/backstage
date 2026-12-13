# NFS: Add a card blueprint and card component for the user settings page

> Draft for a GitHub issue in `backstage/backstage`, following the suggestion template.
> The implementation is on the branch `claude/trusting-mccarthy-c0ptof` in `christoph-jerolimov/backstage`.

### 🔎 Search Terms

```plain
user settings, user-settings-react, UserSettingsCard, blueprint, nfs, general tab
```

### 🗃️ Project Area

Core Framework

### 🔖 Need

In the new frontend system, plugins can add a tab to the settings page with the `SubPageBlueprint`, but they cannot add content to the **General** tab. The built-in Profile, Appearance and Backstage Identity cards are also hard-coded, so integrators cannot disable, replace or rename them.

There is also no shared card component for settings content. Each plugin picks its own card, so settings from different plugins look different from the built-in cards.

This is a follow-up to [#33330](https://github.com/backstage/backstage/issues/33330), which asks for a way to add cards and tabs to the settings page.

### 📝 Proposal

Add a new `@backstage/plugin-user-settings-react` package with:

- `UserSettingsCard`: a Backstage UI card for settings content. It shows a title as a headline in the card header, with an optional description and header actions, similar to `EntityInfoCard` in `@backstage/plugin-catalog-react`.
- `UserSettingsCardBlueprint` (alpha): adds a card to the **General** tab of the settings page.
  - `title` and `description` accept a string or a message selected from a translation ref, and can be overridden through configuration.
  - The content is rendered in a `UserSettingsCard` by default. Set `noCard` to render the content directly.
  - Rendering errors are shown in place of the content. With a card, the title stays visible.

Change `@backstage/plugin-user-settings` to use both:

- The **General** tab accepts cards from extensions.
- The built-in Profile, Appearance and Backstage Identity cards become card extensions (`user-settings-card:user-settings/profile`, `/appearance` and `/identity`), so they can be disabled, overridden or configured.
- All cards on the settings page, including Authentication Providers and Feature Flags, use `UserSettingsCard` in both frontend systems.
- The **General** tab uses the Backstage UI grid in both frontend systems.

Example:

```tsx
import { UserSettingsCardBlueprint } from '@backstage/plugin-user-settings-react/alpha';

const mySettingsCard = UserSettingsCardBlueprint.make({
  name: 'my-settings',
  params: {
    title: 'My Settings',
    loader: () => import('./components/MySettings').then(m => <m.MySettings />),
  },
});
```

Visible changes for adopters:

- The cards on the settings page change from Material UI `InfoCard` to Backstage UI cards. They no longer have a divider below the card title.
- The Feature Flags card shows its description and filter field in the card header.

### 🔄 Alternatives

- Keep using `SubPageBlueprint` for everything. This forces each plugin to add its own tab, even for a single setting.
- Add only a `cards` input to the **General** tab without a blueprint or shared card. Plugins would then need to know the extension ID and data type, and the cards would not look alike.

### Related issues and pull requests

| Reference                                                                                    | State            | Relation                                                                                                                  |
| -------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [#33330](https://github.com/backstage/backstage/issues/33330)                                | Open issue       | Asks for a way to add cards and tabs to the settings page in the new frontend system. This proposal covers the cards.     |
| [#35673](https://github.com/backstage/backstage/pull/35673)                                  | Closed, unmerged | Proposed the same `@backstage/plugin-user-settings-react` package, to host the `useUserProfile` hook.                     |
| [#36968](https://github.com/backstage/backstage/pull/36968)                                  | Open             | Adds a notifications settings tab to the settings page. It could use `UserSettingsCard` for its content.                  |
| [#37523](https://github.com/backstage/backstage/pull/37523)                                  | Open             | Makes page and sub-page titles translatable. It overlaps with the translated **General** tab title in this proposal.      |
| [#37435](https://github.com/backstage/backstage/issues/37435)                                | Open issue       | Plans to migrate the Feature Flags tab to Backstage UI. It overlaps with the new Feature Flags card.                      |
| [#37355](https://github.com/backstage/backstage/pull/37355)                                  | Open             | Moves the user-settings README to backstage.io. The new "Extending the settings page" section needs to move with it.      |
| [#37187](https://github.com/backstage/backstage/pull/37187)                                  | Open             | Moves the user-settings-backend README to backstage.io.                                                                   |
| [#31413](https://github.com/backstage/backstage/pull/31413)                                  | Merged           | Added a storage API blueprint for user settings. Reverted in [#31431](https://github.com/backstage/backstage/pull/31431). |
| [christoph-jerolimov/backstage#17](https://github.com/christoph-jerolimov/backstage/pull/17) | Closed, unmerged | Earlier pull request for this branch in the fork.                                                                         |

### Are you willing to submit a PR?

Yes, the implementation is ready on the branch named above.
