---
examples: [Range, RangeWithPresets, RangeWithInput, RangeFullFeatured, SingleWithDateTime, RangeWithDisabledDates, RangeReadonly]
---

## About

Calendar is a month grid in a popover for picking one date or a range. It is for dates the user needs to see in context: a weekday, a week, a distance from today. For a date they already know, `DateInput` is faster.

It is built from parts. The grid is required; presets, typed fields and a footer with Apply are added when the task needs them. It opens from your own `Button`, so the trigger looks like the rest of the form.

| Option | What it gives |
| --- | --- |
| `type='single'` | One date, one month in view |
| `type='range'` | A start and an end, two months in view |
| `showTime` | A time of day next to the date |
| `minDate`, `maxDate`, `isDateUnavailable` | Days that cannot be picked |
| `readonly` | A fixed period shown on the grid, nothing to pick |

## Anatomy

| Element | Description |
| --- | --- |
| `CalendarTrigger` | Required. Wraps your own `Button`, which opens the popover. |
| `CalendarContent` | Required. The popover itself. |
| `CalendarBody` + `CalendarGrids` | Required. The month grid: one month for a single date, two for a range. |
| `CalendarPresets` | Optional. A side list of quick picks, each with a shortcut key. |
| `CalendarInputHeader` | Optional. Typed date fields above the grid. |
| `CalendarFooter` | Optional. Key hints, Reset and Apply. |

## Best practices

- Do: Use for picking a date or a range by looking at the month, when the weekday or the week matters.
- Do: Add presets when the same ranges are picked again and again: "Last week", "This month".
- Do: Add the footer when the choice should wait for Apply, and set `closeOnSelect={false}` with it.
- Do: Pass date objects from `@internationalized/date`, never a JavaScript `Date`. Day order and the clock come from `DateFormatProvider`, for the whole app.
- Do: Add `CalendarInputHeader` so a date can also be typed.
- Don't: Use for a date the user knows and can type. Use `DateInput` instead, or `DateRangeInput` for a start and an end.
- Don't: Use to show a date as text. Use `FormatDateTime` instead.
- Don't: Wrap `Calendar` in a `Popover`. `CalendarContent` is the popover.
- Don't: Block days without saying why. Name the limit beside the trigger.

### Keep the trigger quiet

The trigger is an outline neutral `Button`.

```dodont
do: QuietTrigger | An outline neutral trigger. It reads as a field, not as the main action.
dont: LoudTrigger | A primary trigger competes with the real main action of the view.
```

## Content

- The trigger says what will be picked: "Select date", "Select period".
- Name a preset by its period: "Last week", not "7d".

## Accessibility

Calendar is fully usable from the keyboard: the grid moves by arrow keys and the presets have keys of their own.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Enter]] or [[Space]] on the trigger | Opens the popover |
| [[←]] [[↑]] [[↓]] [[→]] | Move between days |
| [[Page Up]] [[Page Down]] | Go to the previous or the next month |
| [[Home]] [[End]] | Go to the first or the last day in view |
| [[Enter]] | Picks the day in focus |
| [[Esc]] | Closes the popover and returns focus to the trigger |
| [[T]] [[W]] [[M]] and other preset keys | Pick that preset |

### Focus

- Opening the popover moves focus into the grid. Closing it returns focus to the trigger.
- A day that cannot be picked can still be reached by the arrows, but [[Enter]] does nothing on it.

### Screen readers

- The header buttons are named: "Previous month", "Next month", "Jump to today".
- The trigger is your own `Button`, so its label is the accessible name of the whole picker.

### Your part

- Do: Keep `showKeyboardHints` on. The footer then shows the keys under the grid, and the presets show theirs.
- Do: Give the trigger a label that says what is picked: "Select period", then the picked value.
- Do: Give a custom preset a `shortcut` that does not repeat another preset.
- Don't: Use an icon-only trigger without an `aria-label`.
- Don't: Rely on the range highlight alone. Show the picked dates as text in the trigger or the input header.

## Related

- `DateInput`: a typed date, with no popover.
- `DateRangeInput`: a typed start and end.
- `FormatDateTime`: a date shown as text.
