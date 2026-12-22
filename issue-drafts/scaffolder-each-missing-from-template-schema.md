<!--
Draft for a new issue in backstage/backstage, following the "🪲 Report a bug"
form in .github/ISSUE_TEMPLATE/01_bug.yaml. The headings below match the form
fields, so each section can be pasted into the matching field.

Title: Scaffolder: step `each` is supported and documented, but missing from the Template schema and entity type
Labels (set by the form): type:bug, needs:triage
-->

### 📜 Issue Labels

- [ ] Please familiarize yourself with the issue labels used in this project: [LABELS.md](https://github.com/backstage/backstage/blob/master/LABELS.md)

### 🔎 Search Terms

```
scaffolder each schema, scaffolder step each, Template.v1beta3.schema.json each, TemplateEntityStepV1beta3 each, scaffolder each validation
```

Related, but not the same problem: #18157 (added `each`), #28421 (unhandled error when `each` does not resolve to an array or object), #30107 (secrets within `each`), #28622 (`each` for output values).

### 🗃️ Project Area

Software Templates

### 🔗 External Integration

N/A

### 📝 Description & Context

Template steps support an `each` property that runs a step once per item of an array or object. It was added in #18157, is documented in [Writing Templates](https://backstage.io/docs/features/software-templates/writing-templates#specsteps---action), and is executed by the scaffolder backend.

The property is missing from the two places that describe what a template step looks like:

- `plugins/scaffolder-common/src/Template.v1beta3.schema.json` lists `id`, `name`, `action`, `input`, `if` and `backstage:permissions` for `spec.steps[]`, but not `each`.
- `TemplateEntityStepV1beta3` in `@backstage/plugin-scaffolder-common` has the same set of properties and no `each`. The property only exists on `TaskStep`, typed as `string | JsonArray`, although the backend also accepts an object.

A template with `each` still passes validation, but only because the step schema does not restrict additional properties. This has a few consequences:

- A wrong `each` value is not caught when the template is ingested into the catalog. For example `each: true` or `each: 5` is accepted, and the task later fails at run time with `Invalid value on action <id>.each parameter, must resolve to an array or object`.
- Tooling that relies on the schema, such as editor validation and completion, does not know about `each`.
- Code that reads `entity.spec.steps[].each` gets no type information for it.
- Readers who use the schema or the TypeScript type as the reference for the template format do not find out that the feature exists.

### 👍 Expected Behavior

`each` is part of the step definition in `Template.v1beta3.schema.json` and in `TemplateEntityStepV1beta3`, with the same shape that the backend accepts at run time:

- a templated string, such as `${{ parameters.environments }}`,
- an inline array, such as `['staging', 'production']`, or
- an inline object.

Other values, such as booleans and numbers, are rejected when the template is validated instead of when a task runs.

### 📦 Reproduction Repo

_No response_

### 🥾 Reproduction steps

1. Register a template that uses a valid `each`, and note that neither the schema nor the entity type mention the property:

   ```yaml
   apiVersion: scaffolder.backstage.io/v1beta3
   kind: Template
   metadata:
     name: each-demo
   spec:
     type: service
     owner: team-a
     steps:
       - id: log
         action: debug:log
         each: ['staging', 'production']
         input:
           message: ${{ each.value }}
   ```

2. Change the step to `each: true` and register the template again. The catalog accepts the entity without a validation error.
3. Run the template. The task fails in the `log` step with `Invalid value on action debug:log.each parameter, must resolve to an array or object`.

### Have you read the Code of Conduct?

- [ ] I have read the [Code of Conduct](https://github.com/backstage/backstage/blob/master/CODE_OF_CONDUCT.md)

### Are you willing to submit PR?

Yes, and I have enough information to get started
