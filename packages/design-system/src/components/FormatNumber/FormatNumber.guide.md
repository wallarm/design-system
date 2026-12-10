---
examples: [Standard, WithUnit, Percent, Bytes, NoTooltip, NullValue, InheritTypography]
---

## About

FormatNumber prints a number the same way everywhere. By default it shortens large values, "12k" or "59.6M", and keeps the full figure in a tooltip behind a dashed underline. Use it for counts, percentages and byte sizes shown as text. A count inside a small pill, such as unread items on a tab, is a `NumericBadge`.

You pass the raw number and say what kind it is. Rounding, separators, suffixes and the empty state are built in.

| Option | What it gives |
| --- | --- |
| `type='decimal'` | A plain count (default): `999`, `12k`, `59.6M`, `1.2B` |
| `type='percent'` | A percentage that never rounds to a false 0% or 100%: `<1%`, `>99%` |
| `type='byte'` | A size in decimal units, a thousand to the step: `512 B`, `12.7 MB` |
| `notation='standard'` | The full figure with separators: `59,614,283` |
| `unit` | A word after the number: "requests", "errors" |
| `typography='inherit'` | Font, size and color from the parent, for a heading or a button |

## Best practices

- Do: Use for every number shown as text, and pass the raw value. The component does the rounding.
- Do: Keep the default short form in tables, cards and charts, where numbers are compared at a glance.
- Do: Use `notation='standard'` where the exact figure is the point and there is room for it: billing, limits, a detail page.
- Do: Leave a missing value to the component. `null` and `undefined` print an em dash, so "not recorded" never reads as zero.
- Do: Use `typography='inherit'` for a number inside a heading, a stat or a button.
- Don't: Use for a length of time. Use `FormatDuration` instead.
- Don't: Use for a count in a pill on a tab or a button. Use `NumericBadge` instead.
- Don't: Use for an ID, a port, a year or a status code. They are labels, not amounts. Use `Text`, `Code` or `ResponseCode` instead.
- Don't: Use for typing a number. Use `NumberInput` instead.

### Let the component shorten the number

Short forms line up down a column, and the exact figure stays one hover away.

```dodont
do: ShortNumbers | Short forms are compared at a glance.
dont: RawNumbers | Raw digits have to be counted before they can be compared.
```

## Content

- Suffixes are fixed: `k`, `M`, `B`, `T`, with no space before them. Byte units are `B`, `KB`, `MB`, `GB`, `TB`, after a space.
- Write `unit` as a lowercase plural noun: "requests", not "Requests" or "req".
- On a shortened number the unit moves into the tooltip, so the column heading has to say what is counted.

## Accessibility

FormatNumber renders a `<span>` of text. A shortened value carries its full figure, with the unit, as an `aria-label`.

### Screen readers

- A value that is not shortened is read as it is shown.
- The full figure of a shortened value is in the `aria-label` and in a tooltip. The tooltip opens on hover; the element does not take focus, so it is out of reach from the keyboard.
- With `tooltip={false}` the `aria-label` stays.
- An empty value is an em dash. Its "No data" hint is a hover tooltip.

### Your part

- Do: Say what is counted in a label or a column heading.
- Do: Use `notation='standard'` where every reader needs the exact figure.
- Don't: Carry meaning by the number's color alone. Say "up" or "down" in text or with an icon.

## Related

- `NumericBadge`: a count in a pill.
- `FormatDuration`: a length of time.
- `NumberInput`: a number the user enters.
- `Table`: where numbers are compared down a column.
