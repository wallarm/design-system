---
examples: [Checked, Indeterminate, Disabled, WithDescription, Group, Card, FormField]
---

## About

Checkbox is a yes or no that the user ticks in a form: agree to terms, include an option, pick several from a short list. Each box is independent, so any number can be on. For a setting that takes effect the moment it is flipped, use `Switch`.

A checkbox is assembled from an indicator, a label and an optional description. Several of them that answer one question go into a `CheckboxGroup`, which holds the picked values as a list.

| Option | What it gives |
| --- | --- |
| `checked`, `defaultChecked` | On, off, or `'indeterminate'` for a parent whose children are partly picked |
| `CheckboxGroup` | A set with one `name` and a list of values |
| `variant='card'` on the group | Each option in a bordered card |
| `disabled` | A dimmed box that cannot be changed |

## Anatomy

| Element | Description |
| --- | --- |
| `CheckboxIndicator` | Required. The box with the tick or the dash. |
| `CheckboxLabel` | Required. The name of the option. Clicking it toggles the box. |
| `CheckboxDescription` | Optional. One line of help under the label. |
| `CheckboxGroup` | Optional. Wraps several checkboxes that answer one question. |

## Best practices

- Do: Use for a choice that is saved with the form: a consent, an option to include, several picks from a short list.
- Do: Use one checkbox on its own for a single yes or no, such as "Remember me".
- Do: Put a set under a `FieldSet` with a `FieldLegend`, so the question is asked once.
- Do: Use the indeterminate state for a "select all" box when only some items are picked. You set it; the component only draws the dash.
- Don't: Use for a setting that applies at once, with no Save. Use `Switch` instead.
- Don't: Use when only one option can win. Use `Radio` instead.
- Don't: Stack more than about five options. Use `Select` with `multiple` instead.
- Don't: Add a `FieldLabel` to each checkbox. `CheckboxLabel` is already its label.

## Content

- Sentence case, no period. A label is a few words, not a sentence with clauses.
- Say what the box includes: "Send a weekly report", "Block requests from Tor".
- Extra detail goes to `CheckboxDescription`, not into the label.

### Write the label as a positive

Checked should mean yes.

```dodont
do: PositiveLabel | Ticked means the report is sent. No second thought needed.
dont: NegativeLabel | A ticked "Do not" is a double negative the user has to untangle.
```

## Accessibility

Checkbox is a native checkbox input under the drawn box, so the keyboard and screen readers get the standard behavior.

The tick and dash fade and scale with the checked state. Reduced motion removes these transitions and the press scale; disabled and read-only boxes do not scale on press.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the checkbox |
| [[Shift]] [[Tab]] | Moves focus back |
| [[Space]] | Checks or unchecks it |

### Focus

- Keyboard focus draws a 3px ring around the box.
- A disabled checkbox is skipped by [[Tab]].

### Screen readers

- `CheckboxLabel` is the accessible name.
- The state is announced as checked, not checked, or mixed for indeterminate.

### Your part

- Do: Always place a `CheckboxLabel`. A bare box has no name.
- Do: Name a set with `FieldLegend`, so the question is read before the options.
- Do: Show a validation message with `FieldError` on the wrapping `Field`.
- Do: Say why a checkbox is disabled, in `CheckboxDescription` or beside it. A dimmed box alone reads as broken.
- Don't: Rely on the card border alone to show what is picked. The tick carries the state.

## Related

- `Switch`: one setting that applies at once.
- `Radio`: one option out of a short set.
- `Select`: several picks from a long list, with `multiple`.
- `Field`: the legend, description and error around a set.
