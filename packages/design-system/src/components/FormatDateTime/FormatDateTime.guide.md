---
examples: [DateFormat, DatetimeFormat, DatetimeLayout, WithDescription, NullValue, FutureDate, DateOrderAndHourCycle]
---

## About

FormatDateTime prints a point in time the same way everywhere: "3 hours ago", "11 Feb, 2026", or the date with the time and its timezone. Use it for every timestamp on screen, such as created, last seen or expires. A length of time is a `FormatDuration`; a date the user enters is a `DateInput`.

You pass the raw value (an ISO string, a `Date` or a Unix time in milliseconds) and choose a format by the question the reader is asking. The wording, the timezone and the empty state are built in.

| Option | What it gives |
| --- | --- |
| `format='relative'` | "How long ago?" (default). A dashed underline, the exact moment in a tooltip |
| `format='date'` | "What day?" The year is left out for dates in the current year |
| `format='datetime'` | "At what exact moment?" Date, then time with its timezone |
| `layout` | For `datetime`: `stacked` in two lines (default) or `inline` in one |
| `showSeconds` | Seconds in the tooltip of a relative value (on by default) |

## Best practices

- Do: Use for every date and time shown as text, and pass the raw value. The component does the formatting.
- Do: Pick the format by the fact, not by the container. Recency stays relative in a table too.
- Do: Use `datetime` where the exact moment matters: audit logs, change history, incident timelines.
- Do: Leave a missing value to the component. `null` and `undefined` print an em dash with "No data" on hover.
- Do: Set the day order and the 12 or 24 hour clock once, in `DateFormatProvider`, for the whole app.
- Don't: Use for a length of time such as "1h 30m". Use `FormatDuration` instead.
- Don't: Use for entering a date. Use `DateInput` instead, or `Calendar` for picking one from a month.
- Don't: Use `relative` for a future moment such as "expires in 3 days". A future value prints "Just now". Use `date` or `datetime` instead.
- Don't: Add a tooltip of your own. A relative value already has one, and the other formats show everything.

### Let the component format the date

The same moment reads the same on every page, with the timezone stated.

```dodont
do: FormattedMoment | A readable date, then the time with its timezone.
dont: RawTimestamp | A raw timestamp is hard to read, and its timezone is easy to miss.
```

## Accessibility

FormatDateTime renders a `<time>` element whose `datetime` attribute holds the exact moment in ISO form.

### Screen readers

- The visible text is what is read: "3 hours ago", or the date and the time.
- The exact moment behind a relative value is in a tooltip that opens on hover. The element does not take focus, so the tooltip is out of reach from the keyboard.
- An empty value is an em dash. Its "No data" hint is a hover tooltip too.

### Your part

- Do: Use `datetime` where every reader has to know the exact moment, not only those with a mouse.
- Do: Say what the time refers to in a label or a column heading: "Last seen", "Created".
- Don't: Rely on the tooltip of a relative value for anything the reader must not miss.

## Related

- `FormatDuration`: how long something took.
- `DateInput`: a date the user types.
- `Calendar`: a date or a range picked from a month grid.
- `Attribute`: a labeled date on a detail page.
