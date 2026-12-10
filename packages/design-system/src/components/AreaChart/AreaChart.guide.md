---
examples: [Standard, WithMetric, Filterable, Zoom, Loading, Empty]
---

## About

AreaChart shows volumes over time as filled bands: traffic by type, requests by status. By default the bands stack, so the top edge is the total and each band is one part of it. To compare lines that are not parts of a total, use `LineChart`.

It is built on the `LineChart` plot. Grid, axes, hover card, legend, zoom and the empty frame are the `LineChart` parts. AreaChart adds the root, the body and the band.

| Option | What it gives |
| --- | --- |
| `data`, `series`, `xKey` | The points, the bands and the time field. Sort the data by time yourself |
| `variant` | `stacked`, the default: each band starts where the one under it ends. `standard`: every band starts from zero and they overlap |
| `filteredKeys` | Bands to hide, usually toggled from the legend |
| `onZoomChange` | The range a user picked by dragging |
| `activeKey`, `syncId` | A highlight and a cursor shared by several charts |

## Anatomy

| Element | Description |
| --- | --- |
| `AreaChart` | Required. The root. Holds the data, the series and the variant. |
| `AreaChartBody` | Required. The plot. The bands, grid, axes and hover card go inside it. |
| `AreaChartArea` | Required. One band a series, joined by `seriesKey`. |
| `LineChartGrid`, `LineChartXAxis`, `LineChartYAxis` | Optional. The dashed grid and the two axes. |
| `LineChartTooltip` | Optional. The card with the values under the pointer. |
| `LineChartLegend`, `LineChartLegendItem` | Optional. The series names. |
| `LineChartZoomBrush` | Optional. Zoom by dragging on the plot. |
| `LineChartEmpty` | Optional. The dashed frame for empty and loading. |

## Best practices

- Do: Use the stacked variant for parts of one total that share a unit, when both the total and the mix matter.
- Do: Keep to about five bands. Fold the small ones into "Other".
- Do: Add a legend and the hover card. A band in the middle of a stack cannot be read off the axis.
- Do: For loading, show `LineChartEmpty` with no text, and `Skeleton` in place of the legend labels. For no data, give it a message.
- Don't: Stack values that do not add up, such as rates or percentiles. Use `LineChart` instead.
- Don't: Use the `standard` variant for more than two or three series. Use `LineChart` instead.
- Don't: Use for counts in a few separate buckets. Use `ColumnChart` instead.

## Content

- Series labels are short nouns, the same words the rest of the page uses: "Legitimate", "Blocked".
- The title names the total: "Requests by type".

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
- Focus on a legend item dims the other bands, the same as hover.

### Screen readers

- Bands, axes and grid are hidden. The legend labels are read as text.
- A clickable legend item is announced as a button. A shown series is marked as current, a hidden one is not.

### Your part

- Do: Keep a legend, and give the key numbers as text or in a `Table`. The values in the hover card do not reach the keyboard.
- Do: Offer a date range control near the chart when zoom matters. A drag cannot be started from the keyboard.
- Do: Set `aria-busy` on the `Chart` while it loads.
- Don't: Tell bands apart by color alone. Name them in the legend.

## Related

- `Chart`: the card the chart sits in, with the title and the actions.
- `LineChart`: separate lines, and the parts this chart borrows.
- `ColumnChart`: stacked counts in separate steps of time.
- `PieChart`: shares of a whole at one moment.
