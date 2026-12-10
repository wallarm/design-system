---
examples: [Sizes, WithValue, WithError, Disabled]
---

## About

Input is a single line of free text: a name, a domain, a token. It is only the box. The label, the description and the error come from `Field`, and anything inside the box, such as an icon or a unit, comes from `InputGroup`.

It is a native input, so `type`, `placeholder`, `autoComplete` and the rest work as usual. Inside a `Field` it takes the label, the required mark and the invalid and disabled states on its own.

| Option | Values |
| --- | --- |
| Size | `default` 36px, `medium` 32px, `small` 24px, `inline-edit` 28px |
| States | hover, focus, `error`, `disabled`, read-only |
| Width | Fills its container |
| Type | Any native type: `text`, `email`, `url`, `tel` |

## Best practices

- Do: Use for one line of text the user types freely.
- Do: Wrap it in a `Field` with a `FieldLabel`.
- Do: Set `type` and `autoComplete` to match the data, so the right keyboard and autofill appear.
- Do: Match the size to the row: `default` in forms, `medium` and `small` in toolbars and dense panels.
- Do: Set the width by the layout to hint at the length of the answer.
- Don't: Use for text that runs over a line. Use `Textarea` instead.
- Don't: Use for a number with limits or steps. Use `NumberInput` instead.
- Don't: Use for a value from a known list. Use `Select` instead.
- Don't: Build search or password fields from it. Use `SearchInput` or `PasswordInput` instead.

### The label stays visible

A placeholder disappears with the first character, so it cannot be the label.

```dodont
do: LabelAbove | The label stays while typing. The placeholder is only an example.
dont: PlaceholderAsLabel | Once the user types, nothing says what the field is.
```

## Content

- A placeholder is a short example of a value: "api.example.com". It is optional.
- Never put rules or required instructions in the placeholder. They go to `FieldDescription`.
- Do not end a placeholder with a period.

## Accessibility

Input is a native `<input>`, so typing, selection and screen readers work as in any text field.

### Focus

- Focus draws a 3px ring and a darker border. In the error state the ring is red.
- A disabled input is dimmed and skipped by [[Tab]].
- A read-only input can be focused and its text copied.

### Screen readers

- Inside a `Field`, `FieldLabel` is the accessible name, and the description and error are read with it.
- `error` marks the input as invalid for screen readers as well as drawing the red border.

### Your part

- Do: Label every input with `FieldLabel`. Where no visible label fits, pass `aria-label`.
- Do: Explain an error in `FieldError`. The red border alone says nothing.
- Do: Keep the placeholder optional. The field has to make sense when it is empty and when it is filled.
- Don't: Disable an input to show a fixed value. Use `readOnly`, so it can still be focused and copied.

## Related

- `Field`: the label, description and error around the input.
- `InputGroup`: an icon, a unit or a button inside the box.
- `Textarea`: text of several lines.
- `NumberInput`: a number with limits and steps.
