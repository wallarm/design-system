# Lab WallyIcon — API sketch

The DS `WallyIcon` (`components/WallyIcon`), re-exported: a static `svg` with no Ark, no behavior
and no behaviors primitive to sit on, so the twin is the same code and 1:1 by construction.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `WallyIcon` | `svg` | `wally-icon` | the consumer's | none |

## Props

The DS `WallyIconProps`, unchanged: `variant` (`'simple'`), `size` (`'md'`), every `svg` attribute
but `style`, `ref`, `data-testid`. Types `WallyIconSize`, `WallyIconStyle`.

## Migration from `components/WallyIcon`

None: the same component.
