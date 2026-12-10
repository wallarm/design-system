---
examples: [States, Sizes, Granularity, WithFieldComponents, DateOrderComparison, HourCycleByContext, ReadOnly]
---

## About

DateInput is a field for typing a date the user already knows: an expiry date, a start date, a birthday. The date is split into segments (day, month, year), each typed or stepped on its own. To pick a date by looking at a month, use `Calendar`.

The value is a date object from `@internationalized/date`, never a JavaScript `Date`. The order of day and month and the 12 or 24 hour clock are set once for the app in `DateFormatProvider`, not on the field.

| Option | What it gives |
| --- | --- |
| `granularity` | `day` for a date alone, `hour`, `minute` or `second` to add a time |
| `showTimeDropdown`, `timeStep` | A list of times to pick from, every 30 minutes by default |
| `minValue`, `maxValue` | The earliest and the latest date allowed |
| `size` | `default`, `medium`, `small` |
| `showIcon` | The calendar icon on the left, on by default |
| `error`, `disabled`, `readOnly` | The red invalid state, the locked state, a value that cannot be edited |

## Best practices

- Do: Use for one date the user knows and can type faster than find in a grid.
- Do: Add the time with `granularity='minute'` when the moment matters, in the same field.
- Do: Set `minValue` and `maxValue` when the product has limits, and say the limit in the description: "Within 90 days".
- Do: Put it in a `Field` with a label that says which date this is.
- Don't: Use for a start and an end. Use `DateRangeInput` instead, never two fields wired by hand.
- Don't: Use for a time with no date. Use `TimeInput` instead.
- Don't: Use when the weekday or the week matters, or for presets like "Last week". Use `Calendar` instead.
- Don't: Use to show a date. Use `FormatDateTime` instead.

### A date and its time are one field

Set `granularity` on the date field instead of adding a second field for the time.

```dodont
do: DateWithTime | One field holds the whole moment, and one value comes out.
dont: DateAndTimeApart | Two fields have to be filled, validated and joined by hand.
```

## Content

- The label names the date: "Expires on", "Valid from". Not "Date".
- The default placeholder is "Select a date".
- The month shows as a short name ("Apr") and is typed as a number.

## Accessibility

DateInput is built on React Aria's date field: each segment is a spin button that takes typing and the arrow keys.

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

With `showTimeDropdown`, focus opens the list of times: [[↑]] [[↓]] move through it, [[Enter]] picks, [[Esc]] closes. The time is then picked from the list: digits no longer change the time segments.

### Focus

- The segment in focus is filled with the brand color, and the field shows a 3px ring.
- The clear button appears once any segment is filled, and is a tab stop named "Clear".
- A disabled field is skipped by [[Tab]].

### Screen readers

- Each segment is announced by its part and value: "day", "month", "year".
- The placeholder text is hidden from screen readers.
- The field is not tied to a `FieldLabel` in code, so the label is read only because it comes right before the field.

### Your part

- Do: Put a visible label directly before the field.
- Do: Set `error` on the field and say what is wrong in a `FieldError`. The invalid state of a `Field` does not reach it.
- Don't: Use `readOnly` to display a date. Read-only segments are hidden from screen readers.

## Related

- `Calendar`: pick a date or a range on a month grid.
- `DateRangeInput`: a typed start and end.
- `TimeInput`: a time of day with no date.
- `FormatDateTime`: a date shown as text.
