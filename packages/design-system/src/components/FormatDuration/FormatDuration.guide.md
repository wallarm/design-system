---
examples: [Truncated, IsoDuration, NullValue, InheritTypography]
---

## About

FormatDuration prints how long something took: "1h 30m", "30m 23s", "45s". It keeps the two largest units, so a column of run times stays short and easy to compare. A point in time is a `FormatDateTime`; this component is only for a length of time.

You pass milliseconds or an ISO 8601 duration such as `PT2M13S`. When smaller units were dropped, the value gets a dashed underline and the exact duration appears in a tooltip.

| Option | What it gives |
| --- | --- |
| `value` | Milliseconds, or an ISO 8601 duration string |
| `tooltip` | The exact duration on hover when units were dropped (on by default) |
| `typography='inherit'` | Font, size and color from the parent, for a heading or a button |
| A missing value | An em dash with "No data" on hover |
| A negative or unreadable value | A bare em dash |

## Best practices

- Do: Use for every length of time shown as text: scan time, response time, session length, time to fix.
- Do: Pass the raw milliseconds or the ISO string from the API. Do not convert it first.
- Do: Leave a missing value to the component, so an unknown duration never reads as "0s".
- Do: Use `typography='inherit'` inside a heading, a `Badge` or a button, so the duration takes the text style around it.
- Don't: Use for a moment in time or for "3 hours ago". Use `FormatDateTime` instead.
- Don't: Use for a count or a size. Use `FormatNumber` instead.
- Don't: Use for a live countdown or a ticking timer. The value is printed once from what you pass; it does not count on its own.

### Let the component pick the units

Durations in a column read in the same units and at the same length.

```dodont
do: FormattedDuration | Two units at most. The exact value is one hover away.
dont: RawSeconds | Raw seconds make the reader do the math, and every row has a different length.
```

## Content

- The units are fixed: `d`, `h`, `m`, `s`, lowercase, with no space after the number.
- Anything above zero and under a second reads "<1s". Zero reads "0s".
- A unit of zero between two others is left out: "1h", not "1h 0m".

## Accessibility

FormatDuration renders a `<time>` element whose `datetime` attribute holds the duration in ISO 8601 form.

### Screen readers

- The visible text is what is read: "1h 30m".
- The exact duration behind a shortened value is in a tooltip that opens on hover. The element does not take focus, so the tooltip is out of reach from the keyboard.
- An empty value is an em dash. Its "No data" hint is a hover tooltip too.

### Your part

- Do: Say what was measured in a label or a column heading: "Scan time", "Duration".
- Do: Show the duration in full in text where the seconds matter to every reader.
- Don't: Rely on the tooltip for a value the reader must not miss.

## Related

- `FormatDateTime`: a point in time, relative or exact.
- `FormatNumber`: counts, percentages and byte sizes.
- `Table`: where durations are compared down a column.
