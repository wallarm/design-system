# Lab Text — API sketch

DS `Text`, re-exported (`components/Text/Text.tsx`: a `p`, or the `asChild` child through Radix
`Slot`). No Ark, no behaviors primitive: static typography has no behavior to port. The same file is
the twin, so look, markup and props are the DS's by construction.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Text` | `p` (or the `asChild` child) | — | none | the consumer's |

## Props

The DS's, unchanged: `size`, `weight`, `color`, `align`, `inline`, `grow`, `truncate`, `decoration`,
`lineHeight`, `lineClamp`, `textTransform`, `asChild`, plus native `p` attributes (no `className`,
no `color`).

## Differences from DS

None.
