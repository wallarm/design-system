# Lab SplitButton — API sketch

DS `SplitButton`, re-exported (`components/SplitButton/SplitButton.tsx`: a `div` with
`role='group'` and a CVA recipe that strips the facing corners of its first and last child, and
for outline buttons drops the gap and overlaps the borders). No Ark, no behaviors primitive: the
group has no keys or state, the halves are ordinary buttons. The same file is the twin, so look,
markup and props are the DS's by construction.

Compose it with the lab `Button` for both halves, and the lab `DropdownMenuTrigger asChild` around
the trailing one for a menu.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `SplitButton` | `div` | `group` | `split-button` | the consumer's (cascades through `TestIdProvider`) |

## Props

The DS's, unchanged: `children`, `className`, plus native `div` attributes.

## Differences from DS

None.

## Migration

None: import from the lab path instead of `components/SplitButton`.
