---
examples: [States, Sizes, Granularity, TimeDropdownSteps, ReadOnly]
---

## About

TimeInput is a field for a time of day with no date: when a daily scan runs, when quiet hours start. The hour and the minute are separate segments, typed or stepped one by one.

It is the time half of `DateInput` and follows the same rules. The value is a `Time` object from `@internationalized/date`, and the 12 or 24 hour clock is set once for the app in `DateFormatProvider`, not on the field.

| Option | What it gives |
| --- | --- |
| `granularity` | `minute` by default, `hour` for whole hours, `second` when seconds matter |
| `showTimeDropdown`, `timeStep` | A list of times to pick from, every 30 minutes by default |
| `minValue`, `maxValue` | The earliest and the latest time allowed |
| `size` | `default`, `medium`, `small` |
| `showIcon` | The clock icon on the left, on by default |
| `error`, `disabled`, `readOnly` | The red invalid state, the locked state, a value that cannot be edited |

## Best practices

- Do: Use for a time of day that stands alone: "Run daily at", "Quiet hours from".
- Do: Add `showTimeDropdown` when people pick round times. The time is then chosen from the list, in steps of `timeStep`.
- Do: Leave the dropdown off when any minute is valid, so the time can be typed.
- Do: Put it in a `Field` with a label.
- Do: Set `minValue` and `maxValue` when only some hours are valid, and say the window in the description.
- Don't: Use for a date with a time. Use `DateInput` with `granularity='minute'` instead, not the two side by side.
- Don't: Use for a length of time, like a timeout of 30 minutes. Use `NumberInput` instead, with the unit in the label.
- Don't: Use for a pick from three or four fixed times. Use `Select` instead.
- Don't: Use to show a time. Use `FormatDateTime` instead.

### A time of day, not a length of time

"02:30" in a time field means half past two, never two and a half hours.

```dodont
do: TimeOfDay | A clock time: the scan starts at half past two.
dont: DurationAsTime | A duration in a clock field. Is the timeout 30 minutes, or half past midnight?
```

## Content

- The label ends where the value begins: "Run daily at".
- The default placeholder is "Select time".
- Name the time zone in the description when it matters: "UTC".

## Accessibility

TimeInput is built on React Aria's time field: each segment is a spin button that takes typing and the arrow keys.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to the next segment, then to the clear button, then out |
| [[←]] [[→]] | Move between segments |
| [[↑]] [[↓]] | Change the segment by one |
| [[Page Up]] [[Page Down]] | Change the segment by a larger step |
| [[Home]] [[End]] | Set the segment to its lowest or highest value |
| [[0]] to [[9]] | Type the segment. Focus moves on when it is full |
| [[Backspace]] | Deletes the last digit of the segment |

With `showTimeDropdown`, focus opens the list: [[↑]] [[↓]] move through it, [[Enter]] picks, [[Esc]] closes, and [[Enter]] opens it again. Digits and the arrow keys no longer change the segments.

### Focus

- The segment in focus is filled with the brand color, and the field shows a 3px ring.
- The clear button appears once any segment is filled, and is a tab stop named "Clear".
- Focus stays in the field while the list of times is open.

### Screen readers

- Each segment is announced by its part and value: "hour", "minute", and "AM/PM" on a 12 hour clock.
- The list of times is a list box named "Time selection".
- The field is not tied to a `FieldLabel` in code, so the label is read only because it comes right before the field.

### Your part

- Do: Put a visible label directly before the field.
- Do: Set `error` on the field and say what is wrong in a `FieldError`. The invalid state of a `Field` does not reach it.
- Don't: Use `readOnly` to display a time. Read-only segments are hidden from screen readers.

## Related

- `DateInput`: a date, or a date with a time.
- `NumberInput`: a length of time as a number.
- `FormatDateTime`: a time shown as text.
- `Calendar`: a date picked on a grid, with an optional time.
