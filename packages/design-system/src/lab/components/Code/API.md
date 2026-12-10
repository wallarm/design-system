# Lab Code — API sketch

DS `Code`, re-exported: the same file, so the same API, markup and look by construction. No
Ark/Zag type or import (the `asChild` path is Radix `Slot`).

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Code` | `p` (or the `asChild` child) | — | none (as the DS) | the consumer's |

## Props

The DS's, unchanged: `size`, `weight`, `color`, `italic`, `truncate`, `lineClamp`, `asChild`, and
every `p` attribute.

## Differences from DS

None.

## Migration

None: `import { Code } from '@wallarm-org/design-system/…'` keeps working as is.
