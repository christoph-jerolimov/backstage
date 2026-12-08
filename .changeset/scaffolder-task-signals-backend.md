---
'@backstage/plugin-scaffolder-backend': minor
---

The scaffolder now sends a signal on the `scaffolder:task` channel to the user who started a task whenever the task is created or its status changes, for example when it starts running, completes, fails, or is retried. The signal only contains the task id and its new status. Install the signals plugin to have these signals delivered to the browser; without it, nothing changes. The task log event stream and notifications sent by templates are not affected.
