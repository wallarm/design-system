# Lab NumericBadge — API sketch

The DS `NumericBadge` (`components/NumericBadge`), re-exported: a styled `div` (or the `asChild`
element through Radix `Slot`) with no Ark. Its only behavior, Enter and Space activating a
clickable badge, is a few native key handlers with no state for a behaviors primitive to own, so
the twin is the same code and 1:1 by construction.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `NumericBadge` | `div` (or the `asChild` child) | `numeric-badge` | the consumer's | none |

## Props

The DS `NumericBadgeProps`, unchanged: `type` (`'solid' \| 'secondary' \| 'outline'`), `color`,
`size` (`'default' \| 'small'`), `asChild`, every `div` attribute, `ref`, `data-testid`.

## Migration from `components/NumericBadge`

None: the same component.
