# Extendable global header with blueprints

> Template: 💡 Suggest a change (`.github/ISSUE_TEMPLATE/03_suggestion.yaml`)
> Labels: `type:suggestion`, `needs:triage`

## 🔎 Search Terms

```
global header, app header, top bar, topbar, AppBar, header blueprint, app layout, sidebar
```

## 🗃️ Project Area

Core Framework, Design System

## 🔖 Need

Backstage has no app-wide header. Global entry points have to live in the sidebar, which gets crowded. Examples are search, notifications, the user menu, settings, help and "Create". Adopters who want a top bar must replace the app's root layout and lose extensibility. Plugins can't contribute anything to such a bar.

In the new frontend system:

- `AppLayout` only has the slots `nav` (sidebar) and `content`. The `nav` slot is required, so the sidebar can't be disabled.
- `PluginHeaderActionBlueprint` and the BUI `PluginHeader` and `Header` components are scoped to a plugin or page. They aren't app-wide.

Earlier discussions found that a global header is wanted, but nothing was built:

- In #23424, maintainers favored optional top-bar components and said it shouldn't be the default layout.
- #31412 narrowed its scope to plugin and page headers and explicitly left out an app-wide header.

## 📝 Proposal

Add an optional, app-wide header to the new frontend system that plugins can extend through blueprints. It's built with Backstage UI (BUI).

### Placement

- The header sits above everything on every page, including the plugin header (`PluginHeader`) and page header (`Header`).
- It doesn't change the plugin header, page header or page content.
- The header's config chooses its position:
  - `top`: full width, above the sidebar.
  - `beside`: next to the sidebar, above the content.

### `GlobalHeaderBlueprint`

- Adds a header. More than one header can be added, for example a top bar plus an environment banner, and each one can be disabled or replaced through `app.extensions` config.
- Parameters:
  - `position` (`top` | `beside`)
  - `order` (when several headers are stacked)
  - an optional custom `component`, so the header itself stays fully flexible
- Has an `items` input, laid out in the areas `start`, `center` and `end`.

### `GlobalHeaderItemBlueprint`

- Adds an item to a header, by default the app's default header. Items can be moved to another header with `attachTo` overrides.
- Parameters:
  - `area` (`start` | `center` | `end`)
  - `priority` (order within an area, and which items move into an overflow menu first)
  - responsive visibility (for example, desktop only, or always in the overflow menu on small screens)
  - a lazy `loader`, rendered inside an `ExtensionBoundary`, as `PluginHeaderActionBlueprint` does

### Default items

Each item comes from the plugin that owns the feature. Adopters can disable or reorder them through config.

- Logo and app title (`app`)
- Global search (`search`)
- Notifications bell (`notifications`)
- User and profile menu with settings (`user-settings`)
- Help
- Environment banner
- Command menu trigger (see the separate command menu issue)

### Sidebar

- The sidebar stays the default.
- `AppLayout`'s `nav` slot becomes optional, so adopters can turn the sidebar off with `app/nav: false` and use only the header.

```yaml
app:
  extensions:
    - global-header:app:
        config:
          position: top
    - global-header-item:search/search-bar:
        config:
          area: center
    - app/nav: false # optional: header-only layout
```

## 🔄 Alternatives

- **One swappable header component**, using `SwappableComponentBlueprint`. This is simpler, but plugins can't contribute items, and adopters have to rebuild the whole header to add a single button.
- **Add the header to `PageBlueprint`**, one of the paths discussed in #31412. This mixes the app-wide and page-level concerns and pushes layout opinions into every page.
- **Keep it out of core** and leave it to community plugins, as suggested in #23424. There's prior art in `redhat-developer/rhdh-plugins` (`workspaces/global-header`). However, without core extension points, plugins can't contribute items in a portable way.

## 🔗 Related issues

- #23424: RFC "Modifying navigation and global header" (closed as stale)
- #31412: RFC "New Header for Backstage plugins" (closed as stale, scoped to plugin and page headers)

## ❓ Open questions

- **Default:** should a new app (`create-app`) ship with the header enabled, or should it be opt-in? #23424 argued against making it the default.
- **Mobile:** what happens on small screens? For example, the header collapses into a menu, or merges with the mobile sidebar.
- **Reuse:** can one item definition render in both the header and the sidebar, for example as a nav item? Should it?
- **BUI component:** does this need a new BUI `AppHeader` or top-bar component? BUI's `Header` and `PluginHeader` are page-scoped today.

## Are you willing to submit a PR?

<!-- TODO: pick one option from the template -->
