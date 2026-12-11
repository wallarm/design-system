---
examples: [Range, Ticks, Labeled, WithTooltip, WithInput, RangeWithInput, FieldWithValue, FieldWithError, Disabled]
---

## About

Slider sets an approximate number inside fixed bounds by dragging a handle along a track: a risk threshold, a sample rate, a minimum and maximum. It is for values the user feels for rather than types. When the exact figure matters, use `NumberInput`.

The track and one handle are required; ticks, a typed box and a readout are added when needed. One number in the value gives one handle, two give a range.

| Option | What it gives |
| --- | --- |
| `value`, `defaultValue` | `[40]` for one handle, `[20, 80]` for a range |
| `min`, `max`, `step` | The bounds and the size of one move |
| `SliderMarks` | Ticks on the track, with optional labels such as Low and High |
| `tooltip` on a handle | The value in a bubble while dragging |
| `error`, `disabled`, `readOnly` | States, also taken from a wrapping `Field` |

## Anatomy

| Element | Description |
| --- | --- |
| `SliderControl` | Required. The track and the filled range. Holds the handles and the marks. |
| `SliderThumb` | Required. A handle. One for each number in the value, with `index` 0 and 1 for a range. |
| `SliderMarks` | Optional. Ticks, placed inside `SliderControl`. |
| `SliderInput` | Optional. A numbers-only box bound to one handle. |
| `SliderValue` | Optional. The current value as text. |

## Best practices

- Do: Use for a bounded value where seeing the handle move helps the user choose.
- Do: Show the value in one way only: beside the label, in the drag tooltip, or in a `SliderInput` for users who need an exact figure.
- Do: Pick a `step` that gives round numbers, and align it to the marks when there are any.
- Do: Wrap it in a `Field` for the label, description and error.
- Don't: Use as the only way to enter an exact number or a value in a very wide range, such as a port or a limit. Use `NumberInput` instead.
- Don't: Use to pick one of a few named options. Use `SegmentedControl` or `Radio` instead.
- Don't: Use for on and off. Use `Switch` instead.

### Show the value

A track alone tells where the handle is, not what the number is.

```dodont
do: WithReadout | The number sits beside the track and follows the handle.
dont: WithoutReadout | The user has to guess the value from the position.
```

## Content

- The label names what is set, with its unit: "Sample rate, %".
- Mark labels are one word each and keep to a handful: "Low", "Medium", "High".
- An error says the allowed range: "Enter a value between 0 and 100."

## Accessibility

Slider is fully usable from the keyboard. Each handle is a slider for screen readers.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the handle, then to the next one in a range |
| [[→]] [[↑]] | Increase by one step |
| [[←]] [[↓]] | Decrease by one step |
| [[Shift]] with an arrow, [[Page Up]] [[Page Down]] | Move by ten steps |
| [[Home]] [[End]] | Jump to the minimum or the maximum |
| [[Enter]] in `SliderInput` | Applies the typed number |

### Focus

- A focused handle grows and lifts, the same as on hover. There is no separate ring.
- A disabled slider dims as a whole and its handles cannot be focused or moved.
- A number typed in `SliderInput` is also applied when the box loses focus.

### Screen readers

- Inside a `Field`, a single handle takes its name from `FieldLabel`. Outside one it is named "Value".
- Range handles are named "Minimum" and "Maximum". `aria-label` on a `SliderThumb` replaces any of these.
- With labeled marks, the label is announced in place of the number.

### Your part

- Do: Label the slider with `FieldLabel`, or put an `aria-label` on each `SliderThumb`.
- Do: Explain an error in `FieldError`. The red handle alone says nothing.
- Don't: Hide the value. Show it as text somewhere near the track.

## Related

- `NumberInput`: an exact number, typed or stepped.
- `SegmentedControl`: a few named options.
- `Field`: the label, description and error around the slider.
