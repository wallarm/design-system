# Lab Separator — API sketch

DS `Separator` on the behaviors `separator` primitive (ported from UI SDK at `c0159a7b`), styled
with the DS `separatorVariants` (`components/Separator/classes.ts`, imported). The role,
`aria-orientation` and `data-orientation` are the primitive's root attributes; the twin renders its
own `div` with them (`separatorAttrs`), not `SeparatorRoot`, because the kernel part always writes
`data-slot="separator"` and the DS root has none, so a consumer `data-slot` (TimelineSeparator's
`timeline-separator`) must land. No Ark/Zag type or import (the DS one had none either).

## Sketch

```tsx
<Separator spacing={16} />
<Separator orientation='vertical' decorative={false} />
```

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `Separator` | `div` | none, or the consumer's | the consumer's | none (`separator` root attributes) |
| `FieldSeparator` (`../Field`) | the lab `Separator` | none | `{id}--separator` | as `Separator` |

## Props

The DS `SeparatorProps`, unchanged (`Equals` pinned in the test): `orientation` (`'horizontal'`),
`decorative` (`true`), `spacing`, every `div` attribute, `ref`, `data-testid`.

- **`decorative` default (twin opt-out).** The primitive's is `false` (UI SDK); the twin passes the
  DS default `true` explicitly, so a bare `<Separator />` stays `role="none"`.
- **Owned attributes.** `role`, `aria-orientation` and `data-orientation` come after the spread, as
  in the DS: a consumer value for them is replaced.

## Migration from `components/Separator`

None: same API, markup and classes (the DS oracle tests compare every attribute).
