---
examples: [NoDelta, WithRemainder, LegendOff, Palette, Selectable, Loading]
---

## About

HorizontalBarStack shows one total split into a few named parts: a headline number, one segmented bar and a legend under it. It answers "what is this number made of". With no breakdown, only the number, that is a `Metric`.

It sits inside a `Chart` card. One `data` array drives both the bar and the legend, so their colors always match. The headline is a slot: you compose it from the `Metric` parts and pass it as children.

| Option | What it gives |
| --- | --- |
| `data` | The parts: a name, a value and an optional color each, in your order |
| children | The headline above the bar: `MetricHeader` with `MetricValue` and `MetricDelta` |
| `total` | A denominator larger than the sum: the rest shows as a gray tail |
| `legend={false}` | The bar alone, for a tight tile |
| `onSelect` + `selectedNames` | Click to filter: legend items become buttons, the picked ones stay bright |
| `activeName` + `onActiveNameChange` | Hover shared with another chart |

## Best practices

- Do: Use when one total reads naturally as two to five parts of a whole: findings by severity.
- Do: Sort the parts yourself. The chart keeps your order.
- Do: Give every part a unique name. Hover and selection are joined by name.
- Do: Show `HorizontalBarStackSkeleton` while loading and `ChartEmpty` when there is no data. With an empty `data` the bar and the legend are simply not drawn.
- Do: Keep the filter in your own state. `onSelect` reports the name, you set `selectedNames`.
- Don't: Use for one number with no breakdown. Use `Metric` instead.
- Don't: Use when each part needs its own row and value in view. Use `BarList` instead.
- Don't: Use when the legend should show shares in percent around a total. Use `PieChart` instead.
- Don't: Use for progress toward one goal. Use `Progress` instead.

## Content

- The title names the whole: "Findings by severity". The headline number is that whole.
- Part names are short nouns, the words the rest of the page uses. The legend shows names only; the value of a part appears when the pointer is on its segment.
- The gray tail has no name and no legend item. Say what the denominator is in the title or the headline: "91 of 120".
- A delta gets its color from `sentiment` and its arrow from `trend`, so a rise can be bad news.

## Accessibility

The bar is hidden from screen readers when the legend is shown, and the legend is what gets read. The legend works from the keyboard only when it filters.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to the next legend item, when `onSelect` is set |
| [[Enter]] or [[Space]] | Picks the legend item in focus |

### Focus

- Legend items take focus only when `onSelect` is set. They show an inset focus ring and a tooltip: "Click to filter" or "Remove filter".
- Focus on a legend item fades the other parts, the same as hover.
- Segments never take focus, so the value tooltip of a segment opens by pointer only.

### Screen readers

- With the legend on, the names of the parts are read, without their values.
- With `legend={false}` the bar becomes an image named with every part and its value: "Critical 42, High 31".
- A clickable legend item is announced as a button, and a selected one as current.
- A delta is read as its direction and size: "up 10".
- `HorizontalBarStackSkeleton` marks itself busy.

### Your part

- Do: Put the total in the headline, so the number is read even when the parts are not.
- Do: Give the values of the parts as text or a `Table` when they matter. A keyboard or screen reader user cannot reach the segment tooltips.
- Don't: Tell parts apart by color alone. Keep the legend, or name the parts nearby when it is off.

## Related

- `Metric`: one number with no breakdown, and the parts of the headline.
- `BarList`: each part on its own row, with its value.
- `PieChart`: shares of a whole as a donut with a legend.
- `Chart`: the card every chart sits in.
