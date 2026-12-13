---
'@backstage/plugin-scaffolder-common': patch
---

Added the `each` property of template steps to the `Template` schema and to the `TemplateEntityStepV1beta3` type. The property was already supported when running templates, but was not part of the schema. A step with an `each` value that is not a string, array, or object is now rejected when the template is validated, instead of failing when the template runs. The `each` property of `TaskStep` now also allows an object, to match what is supported when running templates.
