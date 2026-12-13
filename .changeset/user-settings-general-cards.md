---
'@backstage/plugin-user-settings': patch
---

The **General** tab of the settings page can now be extended with additional cards. In the new frontend system, add cards with the `UserSettingsCardBlueprint` from `@backstage/plugin-user-settings-react/alpha`. The `UserSettingsGeneral` component also accepts a new `cards` prop. The built-in **Profile**, **Appearance** and **Identity** cards now use the `UserSettingsCard` component from `@backstage/plugin-user-settings-react`, which changes their look to match Backstage UI cards.
