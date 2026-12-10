---
examples: [DefaultMulti, WithMetric, Filterable, LegendPlacements, Zoom, HighlightedRange, OngoingRange, Loading, Empty]
---

## About

LineChart shows how one or several numbers change over time: requests, error rate, latency. Each series is a line, so they can cross and be compared. When the series are parts of one total, `AreaChart` stacks them.

You pass `data`, one row for each point in time, and `series`, which names the lines. Everything else is a part you add: grid, axes, hover card, legend, zoom.

| Option | What it gives |
| --- | --- |
| `data`, `series`, `xKey` | The points, the lines and the time field. Sort the data by time yourself |
| `filteredKeys` | Lines to hide, usually toggled from the legend |
| `onZoomChange` | The range a user picked by dragging |
| `activeKey`, `syncId` | A highlight and a cursor shared by several charts |

## Anatomy

| Element | Description |
| --- | --- |
| `LineChart` | Required. The root. Holds the data and the series. |
| `LineChartBody` | Required. The plot. The parts below go inside it. |
| `LineChartLine` | Required. One line a series, joined by `seriesKey`. |
| `LineChartGrid`, `LineChartXAxis`, `LineChartYAxis` | Optional. The dashed grid and the two axes. |
| `LineChartTooltip` | Optional. The card with the values under the pointer. |
| `LineChartLegend`, `LineChartLegendItem` | Optional. The series names. |
| `LineChartZoomBrush` | Optional. Zoom by dragging on the plot. |
| `LineChartRange` | Optional. A red band over a stretch of time, such as a spike. |
| `LineChartEmpty` | Optional. The dashed frame for empty and loading. |

## Best practices

- Do: Use for a trend over time, with one to about five lines that share one unit.
- Do: Add a legend when there is more than one line, and the hover card so values can be read.
- Do: For loading, show `LineChartEmpty` with no text, and `Skeleton` in place of the legend labels. For no data, give it a message.
- Do: Give users a way back after a zoom: a "Reset zoom" button in `ChartActions`. The chart has none of its own.
- Don't: Use for parts that add up to a total. Use `AreaChart` instead.
- Don't: Use for a few separate buckets, such as counts by day. Use `ColumnChart` instead.
- Don't: Mix units on one axis, such as requests and milliseconds. Split them into two charts.

## Content

- Series labels are short nouns, the same words the rest of the page uses: "Blocked", "p95".
- Say the unit in the title or on the axis: "Latency, ms".

## Accessibility

The plot is a drawing and is hidden from screen readers. The legend names the series, and it is the only part the keyboard reaches.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to the next clickable legend item |
| [[Enter]] or [[Space]] | Presses the legend item in focus |
| [[Enter]] | Confirms a picked zoom range |
| [[Esc]] | Cancels the zoom |

### Focus

- Only legend items with `onClick` take focus.
- Focus on a legend item dims the other lines, the same as hover.

### Screen readers

- Lines, axes and grid are hidden. The legend labels are read as text.
- A clickable legend item is announced as a button. A shown series is marked as current, a hidden one is not.
- A `LineChartRange` with a `description` adds that text to a list only screen readers get.

### Your part

- Do: Keep a legend, and give the key numbers as text or in a `Table`. The values in the hover card do not reach the keyboard.
- Do: Give every `LineChartRange` a `description`.
- Do: Offer a date range control near the chart when zoom matters. A drag cannot be started from the keyboard.
- Do: Set `aria-busy` on the `Chart` while it loads.
- Don't: Tell lines apart by color alone. Name them in the legend.

## Related

- `Chart`: the card the chart sits in, with the title and the actions.
- `AreaChart`: the same plot for volumes that stack into a total.
- `ColumnChart`: counts in separate steps of time.
- `Metric`: one number with a sparkline, when the trend is only a hint.
