# Lab Heading — API sketch

DS `Heading`, re-exported (`components/Heading/Heading.tsx`: an `h1`, the element `as` names, or
the `asChild` child through Radix `Slot`). No Ark, no behaviors primitive: static typography has no
behavior to port. The same file is the twin, so look, markup and props are the DS's by construction.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Heading` | `h1` (or `as`, or the `asChild` child) | native heading | none | the consumer's |

## Props

The DS's, unchanged: `as`, `size`, `weight`, `color`, `align`, `grow`, `truncate`, `lineClamp`,
`asChild`, plus the rendered element's native attributes.

## Differences from DS

None.
