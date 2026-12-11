---
examples: [Sparkline, SparklineColors, SparklineCurve, Loading]
---

## About

Metric is one number in a card: the headline value, with an optional total, a delta chip and a caption. Use it when the number is the whole story. When the number breaks into named parts, that is a `HorizontalBarStack`.

It sits inside a `Chart` card and is assembled from small parts, all optional. The same parts build the headline of `HorizontalBarStack` and the center of `PieChart`. Nothing in it is clickable.

| Option | What it gives |
| --- | --- |
| `MetricValue` | The large number. A numeric child gets thousands separators |
| `connector` on `MetricTotal` | How the denominator is written: "/120", "of 120" or "120 total" |
| `sentiment` on `MetricDelta` | The color of the chip: green, red or neutral |
| `trend` on `MetricDelta` | The arrow, up or down. Without it the sign of the value decides |
| `MetricSparkline` | A small trend line along the bottom of the card |

## Anatomy

| Element | Description |
| --- | --- |
| `Metric` | Required. The root: stacks the headline and the caption. |
| `MetricHeader` | Required. The row that holds the value, the total and the delta. |
| `MetricValue` | Required. The headline number. |
| `MetricTotal` | Optional. The denominator after the value. |
| `MetricDelta` | Optional. The change chip: an arrow and a number. |
| `MetricCaption` | Optional. One quiet line under the headline. |
| `MetricSparkline` | Optional. The trend over the period. Placed after `Metric` inside `Chart`, not inside `Metric`. |
| `MetricSkeleton` | Optional. The loading placeholder, in place of `Metric`. |

## Best practices

- Do: Use for one number a reader checks at a glance: blocked requests today, open findings.
- Do: Set `sentiment` by what the change means, not by its direction. A rise in attacks is red with an arrow up.
- Do: Add a sparkline when the shape of the period matters. It shows shape, not size: its scale runs from the lowest to the highest point, not from zero.
- Do: Pass sparkline points oldest first and evenly spaced. They are placed by order, not by date.
- Do: Show `MetricSkeleton` while the number loads, so the card does not jump.
- Don't: Use for a number with a breakdown. Use `HorizontalBarStack` or `PieChart` instead.
- Don't: Use the sparkline for a trend people read values from. Use `LineChart` instead: it has axes and a legend.
- Don't: Use for progress toward a goal. Use `Progress` instead.

## Content

- The card title names what is counted: "Blocked requests". The caption adds the scope: "today", "last 7 days".
- Pass the value as a number so it is formatted for you: 12,480, not 12480.
- Say what the delta is compared with in the caption when it is not obvious.
- Match the sparkline color to the delta's sentiment. The two are set separately.

## Accessibility

Metric is static text, so it is read in order like any other text: value, total, delta, caption. It has no keyboard interaction and nothing in it takes focus.

### Screen readers

- The value, the total with its connector word and the caption are read as plain text.
- The delta is an image named with its direction and size: "up 10". The color is not announced.
- The sparkline is hidden: it repeats what the value and the delta already say. Its hover popover opens by pointer only.
- `MetricSkeleton` marks itself busy.

### Your part

- Do: Give the card a `ChartTitle`. A bare number means nothing out of context.
- Do: Say in words whether a change is good or bad when it matters, in the caption. A screen reader gets the direction, not the red or the green.
- Do: Name the sparkline with `role='img'` and an `aria-label` when it shows something the number does not, such as a spike mid-period.
- Don't: Rely on the sparkline popover for values people need. Offer them in a `LineChart` or a `Table`.

## Related

- `HorizontalBarStack`: the same headline with a breakdown under it.
- `LineChart`: a trend with axes, a legend and readable values.
- `Progress`: how far one process has gone.
- `Chart`: the card every chart sits in.
