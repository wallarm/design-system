---
examples: [States, Sizes, Filled, Granularity, DateOrderComparison, ReadOnly]
---

## About

DateRangeInput is one field for typing a start and an end: a report period, a validity window. The two dates share one border and are cleared together. To pick a period by looking at the months, or from presets, use `Calendar` in range mode.

It follows the same rules as `DateInput`. The value is `{ start, end }` made of date objects from `@internationalized/date`, and the day and month order and the clock come from `DateFormatProvider`.

| Option | What it gives |
| --- | --- |
| `granularity` | `day` for dates alone; `hour`, `minute` or `second` adds a time to both ends |
| `showTimeDropdown`, `timeStep` | A list of times to pick from on each end |
| `size` | `default`, `medium`, `small` |
| `showIcon` | The calendar icon on the left, on by default |
| `error`, `disabled`, `readOnly` | The red invalid state, the locked state, a period that cannot be edited |

## Anatomy

The single `DateRangeInput` is the usual choice. The parts are for a layout of your own.

| Element | Description |
| --- | --- |
| `DateRangeProvider` | Required. Holds the value and takes the same props as `DateRangeInput`. |
| `DateRangeStartValue` | Required. The start field. |
| `DateRangeSeparator` | Optional. The mark between the two fields. |
| `DateRangeEndValue` | Required. The end field. |

## Best practices

- Do: Use for one continuous period with a start and an end the user knows.
- Do: Check the period yourself in `onChange`. The field has no minimum or maximum date.
- Do: Put it in a `Field` with a label that names the period: "Report period".
- Don't: Use for one date. Use `DateInput` instead.
- Don't: Use for two dates that are not a period, like a birth date and a hire date. Use two `DateInput` fields instead, each with its label.
- Don't: Use when the user picks by weekday or from presets like "Last week". Use `Calendar` instead.
- Don't: Use to show a period. Use `FormatDateTime` instead.

### A period is one field

The start and the end are one value, so they share one border and one clear button.

```dodont
do: OneRangeField | One field: the two dates read as a period.
dont: TwoDateFields | Two separate fields read as two unrelated dates and have to be joined by hand.
```

## Content

- The label names the period, not the control: "Report period", not "Date range".
- The default placeholder is "Select a date range".
- Say the limit in the description when there is one: "Up to 90 days".

## Accessibility

DateRangeInput is two React Aria date fields in one group, with the same keys as `DateInput`.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves segment by segment through the start, then the end, then to the clear button |
| [[←]] [[→]] | Move between segments, across the separator too |
| [[↑]] [[↓]] | Change the segment by one |
| [[Page Up]] [[Page Down]] | Change the segment by a larger step |
| [[0]] to [[9]] | Type the segment. Focus moves on when it is full |
| [[Backspace]] | Deletes the last digit of the segment |

### Focus

- The segment in focus is filled with the brand color, and the whole field shows a 3px ring.
- The clear button empties both dates. While the field is empty it is hidden and cannot be focused.
- A read-only field has no clear button.

### Screen readers

- Each segment is announced with its part and its end: "month, Start Date", "day, End Date".
- The separator and the placeholder are hidden from screen readers.
- The field is not tied to a `FieldLabel` in code, so the label is read only because it comes right before the field.

### Your part

- Do: Put a visible label directly before the field.
- Do: Set `error` and say what is wrong in a `FieldError`: "The end is before the start".
- Don't: Use `readOnly` to display a period. Read-only segments are hidden from screen readers.

## Related

- `Calendar`: pick a period on a month grid or from presets.
- `DateInput`: one typed date.
- `FormatDateTime`: a date shown as text.
- [Filtering](/patterns/filtering): where a period sits among the filters of a list.
