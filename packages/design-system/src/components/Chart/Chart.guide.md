---
examples: [WithAlwaysVisibleActions, LongTitle, Empty, EmptyWithCustomMessage, CustomSize, Default]
---

## About

Chart is the card every chart of the Charts family sits in: a surface with a hairline, a 32px title bar and room for one chart body. It draws no data itself. For a card that holds other content use `Card`.

The charts are made to be read at a glance on a dashboard or at the top of a list page. Pick the chart by the question it answers, then place it inside a Chart.

| Option | What it gives |
| --- | --- |
| One number | `Metric`, with a delta and an optional sparkline |
| A trend over time | `LineChart` for separate lines, `AreaChart` for volumes that stack |
| Amounts split by kind | `ColumnChart` for steps in time, `BarChart` for named categories |
| A top list | `BarList`: one bar a row, ranked |
| Shares of a whole | `PieChart` for a donut with a legend, `HorizontalBarStack` for one segmented bar |
| Stages of a flow | `Funnel`: how a count narrows from step to step |

## Anatomy

| Element | Description |
| --- | --- |
| `Chart` | Required. The card: surface, border and rounded corners. Full width, as tall as its content. |
| `ChartHeader` | Optional. The title bar, with the title on the left and the actions on the right. |
| `ChartTitle` | Optional. One line of text. A long title is cut with an ellipsis. |
| `ChartActions` | Optional. Buttons at the top right, shown on hover or focus unless `alwaysVisible` is set. |
| A chart body | Required. One of the charts above, with its own parts. |
| `ChartEmpty` | Optional. A centered message in place of the body. Says "No data" unless you pass other text. |

## Best practices

- Do: Put every chart of the family in a Chart, so the tiles of a dashboard share one frame.
- Do: Give the card a title that names the measure.
- Do: Show the chart's own skeleton while data loads and `ChartEmpty` when there is none. The title stays in both.
- Do: Set `alwaysVisible` on `ChartActions` when a button shows a state, such as "Remove filter" on a filtered chart.
- Don't: Use as a general card for text, forms or settings. Use `Card` instead.
- Don't: Put two charts in one card. Give each its own Chart and place them side by side.
- Don't: Use a chart for exact values people look up or export. Use `Table` instead.
- Don't: Use for progress toward one goal. Use `Progress` instead.

## Content

- A title names what is measured: "Requests by status", not "Chart 1".
- Say the unit where it is not obvious: "Latency, ms".
- The empty text says what is missing: "No requests in this period".

## Accessibility

Chart is a frame with no role and no keys of its own. Everything a user can act on inside it is a button you place or a part of the chart body.

### Focus

- The buttons in `ChartActions` stay in the tab order while hidden. When focus enters the card, they appear.
- The card itself never takes focus.

### Screen readers

- The card is a plain container and is not announced as a region or a figure.
- `ChartTitle` is plain text, not a heading.
- The drawing of each chart is hidden. A chart is read through its title, its values and its legend.

### Your part

- Do: Give each icon-only button in `ChartActions` an `aria-label`.
- Do: Put a heading above a group of charts, so people can jump to it.
- Do: Mark the card with `aria-busy` while a chart inside it loads without a skeleton of its own.
- Don't: Rely on hover to reveal an action on touch screens. Set `alwaysVisible` there.

## Related

- `Metric`: the smallest tile, one number with its change.
- `LineChart`: a trend over time, the most common chart body.
- `Table`: the exact values behind a chart.
- [Color](/foundations/color): where the chart palette comes from.
