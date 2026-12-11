---
examples: [Basic, Direction, Alignment, Wrap, GrowShrink]
---

## About

Flex is a flexbox container with its properties as props: direction, alignment, wrapping, and how the box itself grows, shrinks and sizes. For a plain row or column of things with even gaps, `Stack` is shorter.

The difference from `Stack` is small and practical: Flex has no gap until you set one, it is a row by default, and it takes no `className`, so everything goes through props.

| Option | Values |
| --- | --- |
| Direction | `row` (default), `column`, and both reversed |
| Alignment | `align` across, `justify` along, including `between`, `around`, `evenly` |
| Gap | A step of the spacing scale, from 1 to 144. None by default |
| Wrapping | `nowrap` (default), `wrap`, `reverse` |
| Own size | `grow`, `shrink`, `basis` as a fraction, `fullWidth` |

## Best practices

- Do: Use when a child has to grow, shrink or take a fraction of the row: a sidebar and a main area, two columns at one third and two thirds.
- Do: Set `gap` from the spacing scale. Margins on the children break at the edges and when the row wraps.
- Do: Use `asChild` when the flex box has to be another element, for example a `<ul>` or a `<form>`.
- Don't: Use for a simple spaced row or column. Use `Stack` instead.
- Don't: Use for panels the user resizes. Use `Resizable` instead.
- Don't: Reach for it to frame a whole page. Use `Page` instead.

## Accessibility

Flex is a plain `<div>` with no role: it changes how things are placed, not how they are read.

### Screen readers

- Content is read in the order it is written, whatever the visual order.
- The reversed directions flip what the eye sees but not what the keyboard and a screen reader follow.

### Your part

- Do: Keep the written order the same as the visual order.
- Do: Use `asChild` with a semantic element when the group is a list, a form or a navigation.
- Don't: Use `row-reverse` or `column-reverse` to reorder interactive things. Focus then jumps against the reading direction.

## Related

- `Stack`: a row or a column with a default gap.
- `Resizable`: panels with a handle the user drags.
- [Spacing](/foundations/spacing): the scale behind `gap`.
