---
examples: [Inputs, Textareas, Selects, Fieldset, Checkboxes, Radios, Switches]
---

## About

Field is the frame around a form control: the label above it, the description and the error under it, and the mark for required or optional. It is not a control itself. Every control in a form sits in a field, except a search box that explains itself.

The field carries state for its control. Set `required`, `invalid` or `disabled` once on the `Field`, and `Input`, `Textarea` and `Slider` inside it pick that up together with the label. For a group of controls that answer one question, `FieldSet` with `FieldLegend` names the group.

| Option | What it gives |
| --- | --- |
| `required` | Marks the field and makes the control required |
| `invalid` | Turns the control red and ties `FieldError` to it |
| `disabled` | Disables the control |
| `orientation` | `vertical` (default), `horizontal`, or `responsive` inside a `FieldGroup` |

## Anatomy

| Element | Description |
| --- | --- |
| `FieldLabel` | Required. The name of the control. Clicking it focuses the control. |
| The control | Required. One `Input`, `Textarea`, `Select` or other control. |
| `FieldDescription` | Optional. One line of help. |
| `FieldError` | Optional. The error message, with an icon. Render it only while the field is invalid. |
| `FieldIndicator` | Optional. Placed in the label: an asterisk when required, "(Optional)" when not. |
| `FieldAction` | Optional. A small link-style action at the end of the label, such as "Generate". |
| `FieldSet`, `FieldLegend` | Optional. A group of controls under one question. |
| `FieldGroup`, `FieldSeparator` | Optional. A stack of fields with even spacing, and a divider. |

## Best practices

- Do: Use for every labeled control in a form: one field, one control.
- Do: Set `required`, `invalid` and `disabled` on the `Field`, not on the control inside.
- Do: Show the error in place of the description, so the field does not grow two lines of text.
- Do: Mark the smaller group. Where most fields are required, mark only the optional ones.
- Do: Use `FieldSet` with `FieldLegend` when several controls answer one question, such as a set of radios.
- Don't: Add a `FieldLabel` to a single `Checkbox`, `Radio` or `Switch`. They carry their own labels.
- Don't: Use `FieldError` for a problem with the whole form. Use `Alert` instead.
- Don't: Show an error while the user is still typing. Check when they leave the field or submit.
- Don't: Put icons, units or buttons for the control here. Use `InputGroup` instead.

## Content

- Labels are sentence case, one to three words, no colon.
- A description says what to enter or why it is asked, in one sentence.

### An error says how to fix it

Name what is wrong and what a right value looks like. No "please", no blame.

```dodont
do: HelpfulError | The message says what to enter. The user can fix it in one try.
dont: VagueError | "Invalid value" says something is wrong and nothing else.
```

## Accessibility

Field does the wiring between a label, a control and its messages, so a screen reader reads them as one thing.

### Focus

- Field never takes focus itself. Clicking `FieldLabel` moves focus to the control.
- A `FieldAction` is a button and a tab stop of its own.

### Screen readers

- `FieldLabel` is the accessible name of an `Input`, `Textarea`, `Select` or single `Slider` inside the field.
- `FieldDescription` is read as the description of an `Input` or `Textarea`. While the field is invalid, `FieldError` is tied to it as its error message.
- `FieldError` is an alert, so it is announced when it appears.
- `FieldSet` and `FieldLegend` are a native fieldset and legend: the legend is read before the controls in the group.

### Your part

- Do: Give every control a visible `FieldLabel`. A placeholder is not a label.
- Do: Render `FieldError` only when there is an error, and remove it when the value is fixed.
- Do: Check that a control which does not read the field gets its label through `htmlFor` and `id`.
- Don't: Signal an error by the red border alone. Add the message.
- Don't: Use `FieldTitle` as a control's label. It is a visual heading only.

## Related

- `Input`: the most common control inside a field.
- `InputGroup`: icons, units and buttons inside the control's box.
- `Alert`: an error that belongs to the whole form.
- [Create and edit forms](/patterns/create-edit-forms): how fields are laid out and validated in a form.
