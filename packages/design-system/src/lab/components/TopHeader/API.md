# Lab TopHeader — API sketch

The DS `TopHeader` (`components/TopHeader`), re-exported: a flex `div` row, a logo link (`a`, or
the child through Radix `Slot` with `asChild`), an actions `div` and a decorative separator. No
Ark, no behavior and no behaviors primitive to sit on, so the twin is the same code and 1:1 by
construction.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `TopHeader` | `div` | `top-header` | the consumer's | none |
| `TopHeaderLogo` | `a` (or the child, `asChild`) | `top-header-logo` | `{id}--logo` | none |
| `TopHeaderActions` | `div` | `top-header-actions` | `{id}--actions` | none |
| `TopHeaderSeparator` | `div` `role="none"` | `top-header-separator` | none | none |

## Props

The DS props, unchanged: `TopHeaderProps` (every `div` attribute, `ref`, `data-testid`),
`TopHeaderLogoProps` (every `a` attribute, `ref`, `asChild`), `TopHeaderActionsProps` (every `div`
attribute, `ref`). `TopHeaderSeparator` takes `div` attributes and no `ref` (as in the DS).

## Migration from `components/TopHeader`

None: the same component.
