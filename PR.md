## Hey, I just made a Pull Request!

Adds a new `@backstage/plugin-user-settings-react` package and uses it to make the **General** tab of the settings page extensible in the new frontend system. Addresses the card part of #33330.

- **`UserSettingsCard`**: a Backstage UI card for settings content, with a title, an optional description and header actions in the card header.
- **`UserSettingsCardBlueprint`** (alpha): adds a card to the **General** tab. The title and description accept a string or a translation ref message and can be overridden through configuration. Set `noCard` to render the content without a card. Rendering errors are shown in place of the content.
- **`@backstage/plugin-user-settings`**:
  - The built-in Profile, Appearance and Backstage Identity cards are now card extensions, so they can be disabled, overridden or configured.
  - All cards on the settings page use `UserSettingsCard` in both frontend systems, which changes their look from Material UI `InfoCard` to Backstage UI cards.
  - The **General** tab uses the Backstage UI grid in both frontend systems, and its tab title is translated in the new frontend system.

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

Related: #35673 proposed the same package for a different purpose and was closed. #36968, #37523 and #37435 touch the same tabs and may need a rebase on either side.

<!-- TODO before opening the pull request: attach before and after screenshots of the three settings tabs, and remove ISSUE.md and PR.md from the branch. -->

#### :heavy_check_mark: Checklist

<!--- Please include the following in your Pull Request when applicable: -->

- [x] A changeset describing the change and affected packages. ([more info](https://github.com/backstage/backstage/blob/master/CONTRIBUTING.md#creating-changesets))
- [x] Added or updated documentation
- [x] Tests for new functionality and regression tests for bug fixes
- [ ] Screenshots attached (for UI changes)
- [ ] All your commits have a `Signed-off-by` line in the message. ([more info](https://github.com/backstage/backstage/blob/master/CONTRIBUTING.md#developer-certificate-of-origin))

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01SgraPzoecrAbUYESowiUbg
