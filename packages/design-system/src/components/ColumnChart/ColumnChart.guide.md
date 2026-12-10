---
examples: [AdaptiveWidth, CardHeight, ClickableLegend, Loading, Empty]
---

## About

ColumnChart is the vertical stacked columns chart: one column per step in time (an hour, a day), each split by kind. It answers "how much, and of what kind, at each step". When the bars are named things with no time order, that is a `BarChart`.

It sits inside a `Chart` card and borrows the legend, the grid, the Y axis, the popover and the empty frame from `LineChart`. One datum is one column: nothing is sorted or grouped for you.

| Option | What it gives |
| --- | --- |
| `data` + `xKey` | One column per step, oldest first; `xKey` names the field with the step |
| `series` | The parts of every column, in legend order, the first on top |
| `height` on the body | A fixed plot height. Without it the plot follows the card |
| `onClick` on a legend item | Makes the item a button; what the click does is yours |

## Anatomy

| Element | Description |
| --- | --- |
| `ColumnChart` | Required. The root: holds the data and the series. |
| `LineChartLegend` + `LineChartLegendItem` | Optional. The legend above the plot, one item a series. |
| `ColumnChartBody` | Required. The plot. Everything below goes inside it. |
| `ColumnChartStack` | Required. The stacked columns. Place it once. |
| `ColumnChartXAxis` | Optional. The step labels, each centered under its column. |
| `LineChartGrid` + `LineChartYAxis` | Optional. The dashed lines and the value scale. |
| `LineChartTooltip` | Optional. The ruler and the popover with a value for each series. |
| `LineChartEmpty` | Optional. The empty or loading frame, in place of `ColumnChart`. |

## Best practices

- Do: Use for counts over a handful of steps, split into the same few kinds: findings a day, by verdict.
- Do: Pass the steps in time order, oldest first.
- Do: Keep to about five series. Fold the small ones into "Other".
- Do: Let the columns size themselves: 16 to 32px, by how many steps fit the card.
- Do: Give the card room: 220px tall by default, 128px at the least.
- Don't: Use for named categories with no time order. Use `BarChart` instead.
- Don't: Use for many dense steps that read as a trend. Use `AreaChart` instead.
- Don't: Use for one total in parts. Use `HorizontalBarStack` instead.
- Don't: Pass negative values. Parts stack up from zero.

## Content

- The title names the measure and the split: "Findings by verdict".
- Step labels are short: "12 Jan", "14:00". The popover can carry the full date and time zone.
- Legend labels are short nouns. A series total after the label is yours to compute.
- The empty text says what is missing: "No findings in this period".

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
- Columns never take focus, so the ruler and the popover open by pointer only.

### Screen readers

- The columns, the axes and the grid are inside the hidden plot. The legend is what gets read.
- A clickable legend item is announced as a button.
- The popover is a polite live tooltip.
- The loading frame announces nothing by itself.

### Your part

- Do: Keep the legend, with each series total in it. Without it only the title is read.
- Do: Mark the card busy while loading, with `aria-busy` on `Chart`.
- Do: Offer the numbers as a `Table` when each step's value matters.
- Don't: Tell series apart by color alone. Name each one in the legend.

## Related

- `BarChart`: the same stacks lying down, for named categories.
- `AreaChart`: stacked volumes over many steps, read as a trend.
- `LineChart`: the legend, axes and popover this chart borrows.
- `Chart`: the card every chart sits in.
