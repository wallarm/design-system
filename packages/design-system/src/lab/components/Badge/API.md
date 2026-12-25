# Lab Badge — API sketch

DS `Badge`, re-exported (`components/Badge/Badge.tsx`: a `div`, or the `asChild` child through Radix
`Slot`). No Ark, no behaviors primitive: a chip with no state, and at most a button role and
Enter/Space activation, has nothing for one to own. The same file is the twin, so look, markup and props are the DS's by construction.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Badge` | `div` (or the `asChild` child) | `button` with `onClick` (unless the child is a native control) | `badge` | the consumer's |

## Props

The DS's, unchanged: `variant` (`default` / `dotted`), `size` (`small` / `medium` / `large`),
`type` (`solid` / `secondary` / `outline` / `text` / `text-color`), `color` (21 palette names),
`muted`, `textVariant` (`default` / `code`), `asChild`, `className`, plus native `div` attributes.
`onClick` makes the chip clickable (`cursor-pointer`, hover/pressed tint on `::after`, focus ring,
`role='button'`, `tabIndex={0}`, Enter/Space click); the click bubbles, as in the DS. Also exported: `badgeVariants`, `BadgeColor`, `BadgeType`.

## Differences from DS

None.
