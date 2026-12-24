---
examples: [Basic, Card, FormField]
---

## About

Radio lets the user pick exactly one option from a short set where every option is worth seeing: a plan, a mode, a schedule. Picking one clears the others. It is the always-visible counterpart of `Select`.

A radio never stands alone. `RadioGroup` holds the picked value, and each `Radio` inside it is one option built from an indicator, a label and an optional description.

| Option | What it gives |
| --- | --- |
| `value`, `defaultValue` on the group | The picked option |
| `value` on each `Radio` | The option's own id, unique in the group |
| `variant='card'` on the group | Each option in a bordered card |
| `disabled` | On the group or on one option |

## Anatomy

| Element | Description |
| --- | --- |
| `RadioGroup` | Required. Holds the value and stacks the options in a column. |
| `Radio` | Required. One option. |
| `RadioIndicator` | Required. The circle with the dot. |
| `RadioLabel` | Required. The name of the option. |
| `RadioDescription` | Optional. One line of help under the label. |

## Best practices

- Do: Use for one choice out of two to five options that are saved with the form.
- Do: Preselect the safest or the most common option when there is one.
- Do: Put the group under a `FieldSet` with a `FieldLegend` that asks the question.
- Do: Use `variant='card'` when each option needs a description and deserves a larger target.
- Do: Add a "None" option when picking nothing is a valid answer. A picked radio cannot be cleared.
- Don't: Use when several options can be on. Use `Checkbox` instead.
- Don't: Use for a single on or off. Use `Checkbox` in a form, or `Switch` for a setting that applies at once.
- Don't: List more than about five options. Use `Select` instead.
- Don't: Use to switch a view in a toolbar. Use `SegmentedControl` instead.

### Two options or more

A radio is a choice between things, so one radio on its own is never right.

```dodont
do: OptionsInGroup | Two options, one picked. The user can change their mind.
dont: LoneRadio | A single radio cannot be unpicked once it is on. A yes or no is a checkbox.
```

## Content

- Sentence case, no period. Keep the options parallel: all nouns or all verbs.
- The legend asks the question; the labels are the answers.
- Put what an option changes into `RadioDescription`, not into its label.

## Accessibility

Radio is a group of native radio inputs, so the keyboard and screen readers get the standard behavior.

The dot fades and scales when the selection changes. Reduced motion removes this transition and the press scale; disabled and read-only options do not scale on press.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus into the group, to the picked option |
| [[↓]] [[→]] | Pick the next option |
| [[↑]] [[←]] | Pick the previous option |
| [[Space]] | Picks the option in focus |

### Focus

- Keyboard focus draws a 3px ring around the circle.
- The group is one tab stop. Arrows move inside it.
- A disabled option is skipped.

### Screen readers

- The group is announced as a radio group, each option as a radio with its `RadioLabel` as the name.
- Inside a `FieldSet`, the legend is read before the options.

### Your part

- Do: Name the group with `FieldLegend`, or with `aria-label` on `RadioGroup` when there is no visible question.
- Do: Give every option a `RadioLabel`.
- Do: Show a validation message with `FieldError` on the wrapping `Field`.
- Do: Say why an option is disabled, in its `RadioDescription`. A dimmed option alone reads as broken.
- Don't: Rely on the card border alone to show the pick. The dot carries the state.

## Related

- `Checkbox`: several picks, or a single yes or no.
- `Select`: one option from a long list.
- `SegmentedControl`: a compact switch between views.
- `Field`: the legend, description and error around the group.
