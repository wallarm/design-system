---
examples: [WithKbd, WithLoader, WithTooltip, WithSelect, WithTextarea, WithError, Disabled]
---

## About

InputGroup puts things inside the box of an `Input`: a search icon, a unit, a fixed prefix such as "https://", a shortcut hint, a small button. The group draws the border and the focus ring, so the input and its addons read as one control. For a label and messages around the control, use `Field`.

Place the `Input` between `InputGroupAddon` parts. The input keeps its own props: its `error` and `disabled` restyle the whole group.

| Option | What it gives |
| --- | --- |
| `align` on an addon | `inline-start` before the text, `inline-end` after it, `block-end` in a row under a `Textarea` |
| `variant` on an addon | `ghost` for icons and hints, `outline` for a filled cell with a divider |
| `size` on the group | `default` 36px, `medium` 32px, `small` 24px, `inline-edit` 28px |

## Anatomy

| Element | Description |
| --- | --- |
| `Input` or `Textarea` | Required. The control. One in a group. |
| `InputGroupAddon` | Optional. A slot on either side, or under a textarea. |
| `InputGroupText` | Optional. Muted text in an addon: a prefix, a suffix, a unit. |

## Best practices

- Do: Use when something belongs inside the field: an icon, a unit, a fixed part of the value, a loader, a shortcut.
- Do: Use `outline` addons for text that is part of the value, and `ghost` addons for icons and hints.
- Do: Set `error` and `disabled` on the `Input` inside. The group follows.
- Do: Give the group and the `Input` the same `size`.
- Do: Wrap the group in a `Field` for its label and error.
- Don't: Use to join several inputs into one row. Use `Field` with a `FieldGroup` instead.
- Don't: Rebuild search or password fields. Use `SearchInput` or `PasswordInput` instead.
- Don't: Use an embedded `Select` as the main value. It is for a secondary choice, such as a unit or a scope.

### A fixed part goes in an addon

What the user never types should not sit in the placeholder.

```dodont
do: PrefixInAddon | The scheme is fixed and visible. The user types only the domain.
dont: PrefixInPlaceholder | The scheme vanishes on the first key, and the user has to guess if it is needed.
```

## Content

- Addon text is the literal prefix, suffix or unit: "https://", ".com", "ms".
- Keep it to a few characters. A longer hint belongs in `FieldDescription`.

## Accessibility

InputGroup adds no behavior of its own: the control inside keeps its keyboard and its name.

### Focus

- When the control has focus, the ring is drawn around the whole group.
- Clicking an addon moves focus to the control, unless the click lands on a button in the addon.
- Buttons in addons are regular tab stops, in the order they are placed.

### Screen readers

- The group and each addon are exposed as groups. They have no name unless you pass `aria-label`.
- Addon text is not tied to the control. A unit is read only if the label or the description also names it.

### Your part

- Do: Name the unit in the label too: "Timeout, ms".
- Do: Give an icon-only button in an addon an `aria-label`.
- Do: Label the control with `FieldLabel`, the same as a bare `Input`.
- Don't: Put help that the user must read into a tooltip on an addon icon. An icon alone cannot be reached from the keyboard.

## Related

- `Input`: the control inside the group.
- `Field`: the label, description and error around it.
- `SearchInput`: a ready search field.
- `PasswordInput`: a ready password field with show and hide.
