# Lab Stack — API sketch

DS `Stack`, `HStack` and `VStack`, re-exported unchanged (`components/Stack`): a flex column or row
with a spacing-scale `gap` (default 4). No behaviors primitive — it is layout, not a widget — and no
Ark/Zag import (the DS one had none either).

## Sketch

```tsx
<VStack gap={8}>…</VStack>
<HStack gap={4} wrap='wrap'>…</HStack>
```

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `Stack` | `div` (or the child with `asChild`) | none, or the consumer's | the consumer's | none |
| `HStack` | `Stack` with `direction='row'`, `align='center'` | as `Stack` | as `Stack` | none |
| `VStack` | `Stack` with `direction='column'` | as `Stack` | as `Stack` | none |

## Props

The DS props, unchanged (they are the same types).

## Migration

None: same component.
