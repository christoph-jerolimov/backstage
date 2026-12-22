---
'@backstage/e2e-test-utils': patch
---

Added Playwright helpers for common interactions with a Backstage app. The new `test` export provides a `backstage` fixture for signing in as a guest, navigating through the sidebar, and selecting the app theme and language. The same helpers are available for any page through `createBackstagePage`.
