---
examples: [Sizes, WithValue, WithError, Disabled]
---

## About

NumberInput is a field for one exact number that the user can type or nudge: a timeout, a limit, a count. It looks like `Input` with two small stepper buttons on the right.

It starts at 0, not empty, and the value is a string (`'30'`). The steppers are always there. If stepping makes no sense for the value, it is not a NumberInput.

| Option | What it gives |
| --- | --- |
| `min`, `max` | Bounds. A typed value outside them is pulled back when focus leaves the field |
| `step` | How much one press of a stepper or an arrow key changes the value |
| `formatOptions` | Currency, percent or unit formatting |
| `size` | `default`, `medium`, `small`: the same heights as `Input` |
| `error`, `disabled` | The red invalid state and the dimmed, locked state |

## Best practices

- Do: Use for a number the user counts or measures: seconds, requests, retries, percent.
- Do: Set `min`, `max` and `step` to what the product accepts. The bounds are the main reason to pick this field.
- Do: Pass a real `defaultValue`. A zero nobody typed reads as an answer.
- Do: Put it in a `Field`. The label, the invalid state and the disabled state come from there.
- Don't: Use for a number that is a name: a port, a phone, an ID, a ZIP code. Use `Input` instead: nobody adds one to a port.
- Don't: Use for a one-time code. Use `InputOTP` instead.
- Don't: Use for a value the user feels for, or for a range. Use `Slider` instead.
- Don't: Use for a pick from a few fixed numbers, like 10, 25 or 50 rows. Use `Select` instead.

### Say the unit

A bare number means nothing without its unit. Put it in the label.

```dodont
do: UnitInLabel | The label says the number is seconds.
dont: NoUnit | 30 of what? The user has to guess, and a guess of minutes breaks the setting.
```

## Content

- The label names the thing and the unit: "Request timeout, seconds".
- Put the allowed range in the description: "Between 1 and 300".
- The error says what to change: "Enter 300 or less".

## Accessibility

NumberInput is a real text input announced as a spin button, with the stepping on the arrow keys.

### Keyboard

| Key | What it does |
| --- | --- |
| [[↑]] [[↓]] | Raise or lower the value by one `step` |
| [[Shift]] [[↑]] and [[Shift]] [[↓]] | Change it by ten steps |
| [[Home]] [[End]] | Jump to `min` or to `max` |
| [[Enter]] | Applies the formatting to what was typed |

### Focus

- The field is one tab stop. The stepper buttons are for the pointer and are skipped by [[Tab]]: the arrow keys do their job.
- Clicking a stepper keeps focus in the field.
- A disabled field is skipped by [[Tab]].

### Screen readers

- The current value is announced, and so are `min` and `max` when they are set.
- Inside a `Field` the `FieldLabel` is the accessible name.
- The steppers are named "increment value" and "decrease value".

### Your part

- Do: Give the field a visible label through `Field`, or an `aria-label` when there is no room for one.
- Do: Set `min` and `max`. Without them [[Home]] and [[End]] jump to numbers nobody wants.
- Do: Pair `error` with a `FieldError` that says what is wrong.
- Don't: Rely on the red border alone to say a value is out of range.

## Related

- `Input`: for numbers that are names, and any other single line of text.
- `Slider`: for an approximate value or a range.
- `Select`: for a pick from a few fixed values.
- `Field`: the label, description and error around the field.
