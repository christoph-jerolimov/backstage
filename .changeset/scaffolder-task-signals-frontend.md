---
'@backstage/plugin-scaffolder': minor
---

The template task list now refreshes itself for a short time after it loads: the current page reloads every 10 seconds for one minute, and tasks that are waiting or running reload a few times during their first 20 seconds. The reloads start over when you change the filter or page, or come back to the browser tab. With the signals plugin installed, your own tasks also update as soon as their status changes, and new tasks appear on the first page of the list.
