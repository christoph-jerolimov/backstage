---
'@backstage/plugin-scaffolder': minor
---

Added `ScaffolderTaskListContent` and `ScaffolderTaskDetailsContent` to the `/alpha` exports. These are the two views of the `sub-page:scaffolder/tasks` extension, so that an app that replaces the tasks sub-page can swap out one view while still using the default implementation of the other.
