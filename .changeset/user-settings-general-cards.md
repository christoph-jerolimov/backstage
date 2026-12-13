---
'@backstage/plugin-user-settings': patch
---

The **General** tab of the settings page can now be extended with additional cards in the new frontend system, using the `UserSettingsCardBlueprint` from `@backstage/plugin-user-settings-react/alpha`. The built-in **Profile**, **Appearance** and **Backstage Identity** cards are now card extensions as well, so they can be disabled, overridden or given a different title through configuration. The cards on all tabs of the settings page now use the `UserSettingsCard` component from `@backstage/plugin-user-settings-react`, which changes their look to match Backstage UI cards.
