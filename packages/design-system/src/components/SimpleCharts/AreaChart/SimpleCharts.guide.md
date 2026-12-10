---
examples: [Default, Gallery, Sparkline]
---

## About

SimpleCharts is the family of small charts for dashboards and overview pages: a number, a trend, a ranking, shares of a whole, a funnel. They are made to be read at a glance inside a card. For the exact values behind a chart, show a `Table`.

Every chart is a `Chart` card with a title and one chart body inside. Axes, legend, tooltip and zoom are parts you add when needed. Pick the chart by the question it answers.

| Option | What it gives |
| --- | --- |
| One number | `Metric`, with a delta and an optional `MetricSparkline` |
| A trend over time | `LineChart` for separate lines, `AreaChart` for volumes that stack |
| Amounts split by kind | `ColumnChart` for steps in time, `BarChart` for named categories |
| A top list | `BarList`: one bar a row, ranked |
| Shares of a whole | `PieChart` for a donut with a legend, `HorizontalBarStack` for one segmented bar |
| Stages of a flow | `Funnel`: how a count narrows from step to step |

## Anatomy

| Element | Description |
| --- | --- |
| `Chart` | Required. The card around every chart. |
| `ChartHeader` + `ChartTitle` | Optional. The title bar. |
| `ChartActions` | Optional. Buttons at the top right, shown on hover or focus unless `alwaysVisible` is set. |
| A chart body | Required. One of the charts above, with its own parts. |
| `ChartEmpty` | Optional. The "No data" placeholder in place of the body. |

## Best practices

- Do: Use for a summary the reader takes in at a glance: a dashboard tile, the top of a list page.
- Do: Give every chart a title that names the measure and a legend when there is more than one series.
- Do: Show the chart's skeleton while data loads and `ChartEmpty` when there is none.
- Do: Keep a chart to about five series or slices. Fold the small ones into "Other", or split the chart in two.
- Do: Take colors from the chart palette. A hue is not a meaning: red is a series color, not "danger".
- Don't: Use for exact values people look up or export. Use `Table` instead.
- Don't: Use for progress toward one goal. Use `Progress` instead.
- Don't: Use a `PieChart` for many small shares. Use `BarList` instead: bars compare better than slices.

## Content

- A title names what is measured: "Requests by status", not "Chart 1".
- Legend labels are short nouns, the same words the rest of the page uses.
- Say the unit where it is not obvious, in the title or on the axis: "Latency, ms".
- The empty text says what is missing: "No requests in this period".

## Accessibility

The drawings are hidden from screen readers, so a chart is read through its title, its values and its legend. The parts a user can act on work from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to a clickable legend item, bar row or funnel step, and to the buttons in `ChartActions` |
| [[Enter]] or [[Space]] | Presses the item in focus, for example to filter by it |

### Focus

- Legend items and bar rows take focus only when they have a click handler.
- `ChartActions` appears when focus enters the card.

### Screen readers

- The plot of a line, area, column, bar or pie chart is hidden. The legend and the values in text are what is read.
- A clickable legend item or row is announced as a button, and the picked one as current.
- A delta is read as its direction and size: "up 10".
- A loading skeleton marks the card as busy.

### Your part

- Do: Keep the legend, or give the same numbers as text. Without them a screen reader gets only the title.
- Do: Offer the data as a `Table` when people need the exact values.
- Don't: Tell series apart by color alone when it matters. Name them in the legend.

## Related

- `Table`: the exact values behind a chart.
- `Progress`: how far one process has gone.
- [Color](/foundations/color): where the palette comes from.
