---
examples: [StepTypes, WithDescription, Navigation, WithFooter, InDrawer, LongLabel, SixSteps, CustomIndicator]
---

## About

Stepper is a row of numbered steps for a task split into a few screens, such as creating a policy in a drawer. It shows where the user is, what is done and what has a problem, and lets them jump to any step.

It never blocks a step: every step is a button, back and forward. The page decides each step's status, and the current step is always shown as active.

| Option | What it gives |
| --- | --- |
| `count` | The number of steps, one to six |
| `step`, `onStepChange` | The current step held by the page, counted from 0 |
| `status` on a step | `upcoming` (default), `completed` with a check, `danger` with an exclamation mark |
| `StepperDescription` | A second line under the title, such as "Optional" |

## Anatomy

| Element | Description |
| --- | --- |
| `StepperList` | Required. The bar of steps. |
| `StepperItem` | Required. One step, with its `index` and `status`. |
| `StepperTrigger` | Required. The button of the step. Holds the indicator, the title and the description. |
| `StepperIndicator` | Required. The badge with the number, the check or the exclamation mark. |
| `StepperTitle` | Required. The name of the step. |
| `StepperSeparator` | Optional. The line to the next step. |
| `StepperContent` | Optional. The body of a step, shown while that step is current. |
| `StepperPrevTrigger`, `StepperNextTrigger` | Optional. Wrap your Back and Next `Button` with `asChild`. |

## Best practices

- Do: Use for a task of three to six steps that go in order, where seeing the whole path helps.
- Do: Mark a finished step `completed` and a step with invalid fields `danger`, so the user knows where to return.
- Do: Keep each step's body in a `StepperContent`. All bodies stay mounted, so fields keep their values.
- Do: Put Back and Next in the footer, and swap Next for the submit button on the last step.
- Don't: Use for sections of equal rank with no order. Use `Tabs` instead.
- Don't: Use to show where a page sits in a hierarchy. Use `Breadcrumbs` instead.
- Don't: Use to show how far a running job has gone. Use `Progress` instead.
- Don't: Split a short form or a two-step task into steps. One screen is faster.

## Content

- Sentence case, no period. A title longer than 320px is cut with an ellipsis and shown in full in a tooltip.

### Name the step, not its number

The badge already shows the number. The title says what the step is about, in one or two words.

```dodont
do: NamedSteps | Each title names the step, so the path reads at a glance.
dont: NumberedSteps | "Step 1" repeats the badge and says nothing about what comes next.
```

## Accessibility

Stepper is an ordered list of native buttons, so every step is reached and opened from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the next step button, then to the first control of the current step |
| [[Shift]] [[Tab]] | Moves focus back |
| [[Enter]] or [[Space]] | Makes the step in focus the current one |

### Focus

- Keyboard focus draws a 3px ring around the step.
- Back is disabled on the first step and Next on the last. A disabled button is skipped by [[Tab]].
- When the footer swaps Next for a submit button, hand focus to the new button yourself.

### Screen readers

- The current step carries `aria-current="step"`.
- A completed step is read with ", Completed" after its title and a danger step with ", Has errors". Change the words with `statusLabels`.
- The badge and the line between steps are hidden.

### Your part

- Do: Name the list with `aria-label` on `StepperList`: "Create policy steps".
- Do: Say what is wrong inside a `danger` step, next to the fields. The red badge only points to the step.
- Don't: Replace the indicator with an icon that carries meaning of its own. It is hidden from screen readers.

## Related

- `Tabs`: sections of equal rank with no order.
- `Drawer`: where a multi-step create flow usually lives.
- `Progress`: how far a running job has gone.
- [Create and edit forms](/patterns/create-edit-forms): when a form needs steps at all.
