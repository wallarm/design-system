---
examples: [Selectable, TwoSlices, SingleSlice, CustomColors, TruncatedLabelsWithTooltip, WidthVariants, ZeroTotal, Loading]
---

## About

PieChart is a donut with a legend beside it, for a few shares of one whole: response codes, traffic sources, error kinds. The total can stand in the middle of the donut. For one thin segmented bar in place of the donut use `HorizontalBarStack`.

You pass `data` once. The donut draws the slices, and you build the legend row by row, each row tied to a slice by `name`. Pointing at a slice lights its row and dims the other slices, and the other way round.

| Option | What it gives |
| --- | --- |
| `data` | The slices: a name, a value and a color each |
| `total` | Another base for the percents, such as the total before a filter. By default it is the sum of the values |
| `selectedNames` | The picked slices stay bright, the rest fade |
| `activeName`, `onActiveNameChange` | The hovered slice under your control, to share a hover between two charts |
| `onClick` on a legend row | A row that works as a button, for example to filter the page |

## Anatomy

| Element | Description |
| --- | --- |
| `PieChart` | Required. The root. Holds the data for the donut and the legend. |
| `PieChartDonut` | Required. The donut, at a fixed size. |
| `PieChartCenter` with `PieChartCenterValue` and `PieChartCenterLabel` | Optional. The number and its unit in the middle of the donut. |
| `PieChartLegend` | Required. The column of rows beside the donut. |
| `PieChartLegendItem` | Required. One row, joined to a slice by `name`. |
| `PieChartLegendValue`, `PieChartLegendPercent`, `LegendDot` | Optional. The value, the share and the dot between them. |
| `PieChartSkeleton` | Optional. The loading view, in place of the whole chart. |

## Best practices

- Do: Use for two to five parts that add up to one whole.
- Do: Order the slices from largest to smallest, and the legend rows the same way.
- Do: Fold the small shares into one "Other" slice.
- Do: Show the value or the percent in every legend row.
- Do: Show `PieChartSkeleton` while data loads and `ChartEmpty` when there is nothing to show.
- Don't: Use for many small shares or for ranking. Use `BarList` instead: bars compare better than slices.
- Don't: Use for values that do not add up to a whole, such as latency by endpoint. Use `BarList` or `BarChart` instead.
- Don't: Drop the legend. A slice has no label of its own.

## Content

- A legend label is a short noun, the same word the rest of the page uses: "Blocked", "4xx".
- The center holds one number and one word for its unit: "12,4k requests". `PieChartCenterLabel` can pick the singular or the plural for you.

## Accessibility

The donut is a drawing for the eye. The legend carries the same data as text and is the part the keyboard and screen readers use.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to the next clickable legend row |
| [[Enter]] or [[Space]] | Presses the row in focus |

### Focus

- Only legend rows with `onClick` take focus. They show the focus ring inside the row.
- Focus on a row highlights its slice, the same as hover.

### Screen readers

- The donut and its center are hidden.
- Legend rows are read as text: label, value, percent.
- A clickable row is announced as a button. A selected row is announced as current.
- `PieChartSkeleton` marks the chart as busy and announces the change when data arrives.
- The slices animate in on load. With reduced motion turned on they appear at once.

### Your part

- Do: Keep a legend row for every slice. Without it a slice does not exist for a screen reader.
- Do: Repeat the total in the title or in text when it matters. The center of the donut is not read.
- Don't: Tell slices apart by color alone.

## Related

- `Chart`: the card the chart sits in, with the title and the empty state.
- `BarList`: many items ranked, or values that are not shares.
- `HorizontalBarStack`: shares of a whole as one segmented bar.
- [Color](/foundations/color): where the slice colors come from.
