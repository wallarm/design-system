---
examples: [Colors, GrayStart, StepsByCount, WithDelta, LongContent, TinyStep, Loading, Empty]
---

## About

Funnel shows how a count narrows from stage to stage of one flow, left to right: detected, reviewed, confirmed. Each stage has a title cell (name, count, optional delta and caption) over one smooth ribbon, scaled to the largest step. When the rows are independent items and not stages, that is a `BarList`.

It sits inside a `Chart` card and is built from children: one `FunnelStep` per stage, in order. There is no data array. Hover or focus on a step keeps it bright and fades the others.

| Option | What it gives |
| --- | --- |
| `color` | The hue of the ribbon, blue by default. The steps run from light to dark |
| `start='gray'` | A gray first step and one solid shade for the rest: the first stage as the baseline |
| `delta` on a step | A slot for a `MetricDelta` chip after the count |
| `caption` on a step | Up to two lines under the count, for a rate or a note |
| `onClick` on a step | Makes the step a button; what the click does is yours |

## Anatomy

| Element | Description |
| --- | --- |
| `Funnel` | Required. The root: draws the ribbon from its steps. |
| `FunnelStep` | Required. One stage: `name` and `value`. A direct child of `Funnel`, two to six of them. |
| `FunnelSkeleton` | Optional. The loading placeholder, in place of `Funnel`. |

## Best practices

- Do: Use for consecutive stages of one flow, where each step is a part of the one before.
- Do: Keep to two to six steps.
- Do: Pass steps as direct children or an array. A step inside a wrapper or a fragment is not drawn.
- Do: Size the card so every step fits: each needs 120px. A narrower card scrolls sideways.
- Do: Show `FunnelSkeleton` with the coming step count while loading, and `ChartEmpty` when there is no data.
- Don't: Use for independent categories or a ranking. Use `BarList` instead.
- Don't: Use for one total split into parts. Use `HorizontalBarStack` or `PieChart` instead.
- Don't: Read a hue as a meaning. Red is a color of the ribbon, not "danger".

## Content

- A step name is one or two words, a state or a past participle: "Detected", "Confirmed". It is cut to one line.
- Large counts are shortened on screen.
- The funnel does not compute drop-off. Put the rate in the caption when it matters: "62% of detected".
- A delta compares the step with the previous period, not with the previous step.

## Accessibility

The ribbon is hidden from screen readers and the title cells carry the content, as an ordered list. A step works from the keyboard only when it is clickable.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to the next clickable step |
| [[Enter]] or [[Space]] | Presses the step in focus |

### Focus

- A step takes focus only when it has `onClick`. It shows an inset focus ring and the hover tint, and the other steps fade.
- A disabled step stays a button but does nothing.
- The sideways scroll is not reachable from the keyboard unless a step is clickable.

### Screen readers

- The steps are an ordered list, so the position of each stage is announced.
- A clickable step is a native button. A shortened count is read as the full number.
- A delta is read as its direction and size: "up 10".
- `FunnelSkeleton` marks itself busy.
- The entrance animation and the fade are off under reduced motion.

### Your part

- Do: Name the stages in words. The light shades are faint, so the names carry the order, not the color.
- Do: Give the card enough width that the funnel never scrolls.
- Don't: Put the only way to a view on a funnel step. Offer the same link elsewhere on the page.

## Related

- `BarList`: independent rows, ranked.
- `HorizontalBarStack`: one total split into parts.
- `Metric`: one number, and the source of the delta chip.
- `Chart`: the card every chart sits in.
