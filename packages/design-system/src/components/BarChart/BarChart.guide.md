---
examples: [Totals, LongLabels, RowCount, ClickableLegend, Loading, Empty]
---

## About

BarChart is the horizontal stacked bars chart: one row per named thing (an application, a host, an endpoint), each bar split by kind. It answers "how much, and of what kind, for each one". When the bars are steps in time, that is a `ColumnChart`.

It sits inside a `Chart` card. Rows are drawn in the order you give, 32px each, so the card grows with the data. The legend is the one `LineChart` uses.

| Option | What it gives |
| --- | --- |
| `data` + `yKey` | One row per item; `yKey` names the field with the label |
| `series` | The parts of every bar, in legend order, the first on the left |
| `total` on the body | Where the row total sits: at the end (default), before the bar, or nowhere |
| `onClick` on a legend item | Makes the item a button; what the click does is yours |

## Anatomy

| Element | Description |
| --- | --- |
| `BarChart` | Required. The root: holds the data and the series. |
| `LineChartLegend` + `LineChartLegendItem` | Optional. The legend above the rows, one item a series. |
| `BarChartBody` | Required. The plot. Everything below goes inside it. |
| `BarChartStack` | Required. The stacked bars. Place it once. |
| `BarChartYAxis` | Required. The row labels and the row totals. |
| `BarChartXAxis` + `BarChartGrid` | The axis is required: it sizes the bars. Keep it hidden with `hide`. The grid is optional, for a visible scale only. |
| `BarChartTooltip` | Optional. The popover over a bar: the full label and a value for each series. |
| `BarChartEmpty` | Optional. The empty or loading frame, in place of `BarChart`. |

## Best practices

- Do: Use for comparing named items that each break into the same few kinds: findings by application, split by verdict.
- Do: Sort the rows yourself, usually largest first. The chart keeps your order.
- Do: Keep the row total visible. It is the only number on the row.
- Do: Keep to about five series. Fold the small ones into "Other".
- Do: Pass the coming row count to `BarChartEmpty` while loading, so the card does not jump.
- Don't: Use for steps in time. Use `ColumnChart` instead.
- Don't: Use for a ranking of single values with no split. Use `BarList` instead.
- Don't: Use for one total in parts. Use `HorizontalBarStack` instead.
- Don't: Use for a list people act on. Rows cannot be clicked: use `Table` instead.

## Content

- The title names the measure and the split: "Findings by application".
- A long row label is cut with an ellipsis. The popover shows it in full.
- Legend labels are short nouns. A series total after the label is yours to compute.
- The empty text says what is missing: "No findings in this period". There is no default.

## Accessibility

The plot is hidden from screen readers, so the chart is read through its title and its legend. Only a clickable legend works from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to the next clickable legend item |
| [[Enter]] or [[Space]] | Presses the legend item in focus |

### Focus

- A legend item takes focus only when it has `onClick`. It shows an inset focus ring.
- Focus on it fades the other series, like hover.
- Rows never take focus: the popover opens by pointer only.

### Screen readers

- Row labels and totals are inside the hidden plot. The legend is what gets read.
- A clickable legend item is announced as a button.
- The popover is a polite live tooltip.
- The loading frame announces nothing.

### Your part

- Do: Keep the legend, with each series total in it. Without it only the title is read.
- Do: Mark the card busy while loading, with `aria-busy` on `Chart`.
- Do: Offer the numbers as a `Table` when each row's value matters.
- Don't: Tell series apart by color alone.

## Related

- `ColumnChart`: the same stacks standing up, for steps in time.
- `BarList`: a ranking of single values, one bar a row.
- `HorizontalBarStack`: one total split into parts.
- `Chart`: the card every chart sits in.
