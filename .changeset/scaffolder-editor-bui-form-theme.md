---
'@backstage/plugin-scaffolder': patch
---

The `sub-page:scaffolder/editor` extension now accepts the `enableBackstageUi` config option, so that the form previews in the template editor can use the experimental BUI form theme. Previously the option was only available on `sub-page:scaffolder/templates`, and the template editor always previewed forms with the MUI theme.

```yaml
app:
  extensions:
    - sub-page:scaffolder/editor:
        config:
          enableBackstageUi: true
```
