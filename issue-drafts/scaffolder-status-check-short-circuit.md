<!--
Draft for a new issue in backstage/backstage, following the "🪲 Report a bug"
form in .github/ISSUE_TEMPLATE/01_bug.yaml. The headings below match the form
fields, so each section can be pasted into the matching field.

Title: Scaffolder: step with `if: ${{ parameters.x or failure() }}` is skipped after a failure when `parameters.x` is true
Labels (set by the form): type:bug, needs:triage
-->

### 📜 Issue Labels

- [ ] Please familiarize yourself with the issue labels used in this project: [LABELS.md](https://github.com/backstage/backstage/blob/master/LABELS.md)

### 🔎 Search Terms

```
scaffolder failure() short circuit, scaffolder always() failure() if condition, scaffolder status check function skipped, scaffolder step skipped because a previous step failed, scaffolder failure() or
```

Related: #32891 and #32890, which added the `always()` and `failure()` status check functions.

### 🗃️ Project Area

Software Templates

### 🔗 External Integration

N/A

### 📝 Description & Context

The `always()` and `failure()` status check functions let a step run after an earlier step has failed. Whether such a step runs depends on the order of the operands in its `if` expression, which is surprising.

After a failure, a step with this condition is skipped whenever `parameters.x` is true, although the condition as a whole is true:

```yaml
if: ${{ parameters.x or failure() }}
```

The same condition with the operands swapped runs the step:

```yaml
if: ${{ failure() or parameters.x }}
```

The cause is how the scaffolder backend selects the steps to attempt after a failure. In `NunjucksWorkflowRunner`, it renders the `if` expression and checks whether `always()` or `failure()` was _called_ while rendering. It does not look at the result of the expression at that point. Because `or` short-circuits, `failure()` is never called when `parameters.x` is true, so the step is treated as a step without a status check function, and is skipped with the message `Skipping step <id> because a previous step failed`.

The same happens with `${{ parameters.x and failure() }}` when `parameters.x` is false: `failure()` is not called either. There the step would be skipped anyway, so the outcome matches the expected one, which makes the `or` case harder to spot.

The [status check function documentation](https://backstage.io/docs/features/software-templates/writing-templates#status-check-functions---always-and-failure) says that the scaffolder "only attempts later steps whose `if` expression invokes one of these status check functions". This matches the implementation, but it does not make clear that an expression which contains `failure()` may still not invoke it.

### 👍 Expected Behavior

A step whose `if` expression uses `always()` or `failure()` is evaluated after a failure regardless of the order of the operands, and runs when the expression as a whole is true. With `parameters.x` set to `true`, both `${{ parameters.x or failure() }}` and `${{ failure() or parameters.x }}` run the step after a failure.

If depending on the evaluation order is intended, the documentation should state that the status check function must come first in the expression.

### 📦 Reproduction Repo

_No response_

### 🥾 Reproduction steps

I reproduced this in `NunjucksWorkflowRunner.test.ts`, in the `step status check functions (always/failure)` suite, with a task that has a `true` parameter named `yes` and these steps after a failing step:

```ts
{ id: 'last', name: 'last', action: 'cleanup-action', if: '${{ parameters.yes or failure() }}' },
{ id: 'first', name: 'first', action: 'cleanup-action', if: '${{ failure() or parameters.yes }}' },
```

The action is called once, for the `first` step. The `last` step is skipped.

An equivalent template, which I have not run end to end:

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: status-check-short-circuit
spec:
  type: service
  owner: team-a
  parameters:
    properties:
      notify:
        type: boolean
        default: true
  steps:
    - id: fail
      name: Fail
      action: my:failing:action # any action that fails

    - id: statusCheckLast
      name: Status check last
      action: debug:log
      if: ${{ parameters.notify or failure() }}
      input:
        message: 'parameters.notify or failure()'

    - id: statusCheckFirst
      name: Status check first
      action: debug:log
      if: ${{ failure() or parameters.notify }}
      input:
        message: 'failure() or parameters.notify'
```

1. Run the template with `notify` checked. After the `fail` step fails, `statusCheckLast` is skipped with `Skipping step statusCheckLast because a previous step failed`, and `statusCheckFirst` runs.
1. Run the template again with `notify` unchecked. Both steps run.

### Have you read the Code of Conduct?

- [ ] I have read the [Code of Conduct](https://github.com/backstage/backstage/blob/master/CODE_OF_CONDUCT.md)

### Are you willing to submit PR?

Undecided
