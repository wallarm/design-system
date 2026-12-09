# Lab Flex — API sketch

DS `Flex`, re-exported (`components/Flex/Flex.tsx`): a `div`, or the `asChild` child through
Radix `Slot`, with the flex props as CVA variants. No Ark, no behavior, so the look and API are the
DS's by construction.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Flex` | `div` (or the `asChild` child) | — | none (the DS root has none; a consumer one lands) | the consumer's |

## Props

The DS's, unchanged: `inline`, `direction`, `align`, `justify`, `wrap`, `gap`, `grow`, `shrink`,
`basis`, `fullWidth`, `asChild`, the native `div` attributes but `className`, and `ref`.

## Differences from DS

None. No migration.
