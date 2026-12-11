---
examples: [Basic, Direction, Alignment, Spacing, Wrap, FlexBehavior]
---

## About

Stack places its children in a column or a row with an even gap between them. It is the everyday layout tool: the fields of a form, a row of buttons, an icon next to a label. When a child has to grow or take a fraction of the space, use `Flex`.

It comes in three names. `VStack` is a column, `HStack` is a row with its items centered on the cross axis, and `Stack` takes a `direction` when the direction changes at run time.

| Option | Values |
| --- | --- |
| Direction | `VStack` for a column, `HStack` for a row, `direction` on `Stack` |
| Gap | A step of the spacing scale, from 0 to 144. 4 by default |
| Alignment | `align` across, `justify` along |
| Wrapping | `nowrap` (default), `wrap`, `reverse` |
| Own size | `fullWidth`, `flexGrow`, `flexShrink` |

## Best practices

- Do: Use for any group of things in a line with even space between them.
- Do: Write `VStack` or `HStack` instead of `Stack` with a `direction`. The name says the layout at a glance.
- Do: Pick the gap from the spacing scale by how close the things are in meaning: tight inside a group, wider between groups.
- Do: Nest stacks for a layout with two rhythms: a wide `VStack` of sections, a tight `VStack` inside each.
- Don't: Put bare text straight inside. Only elements are kept, so the text is dropped. Wrap it in `Text`.
- Don't: Space the children with margins. Use `gap` instead.
- Don't: Use when a child has to grow or take a share of the width. Use `Flex` instead.
- Don't: Use for rows and columns that have to line up in both directions. Use a CSS grid instead.

## Accessibility

Stack is a plain `<div>` with no role: it changes how things are placed, not how they are read.

### Screen readers

- Content is read in the order it is written, whatever the visual order.
- A stack does not group its children for a screen reader. A group that needs a name needs a real element.

### Your part

- Do: Keep the written order the same as the visual order.
- Do: Use `asChild` with a semantic element when the stack is a list, a form or a navigation.
- Don't: Use the reversed directions to reorder interactive things. Focus then jumps against the reading direction.

## Related

- `Flex`: when children grow, shrink or take fractions.
- `Separator`: a line between the items of a stack.
- [Spacing](/foundations/spacing): the scale behind `gap`.
