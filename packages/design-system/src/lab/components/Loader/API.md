# Lab Loader — API sketch

The DS `Loader` (`components/Loader`), re-exported: an `animate-spin` svg (`circle` or `sonner`)
with no Ark, no behavior and no behaviors primitive to sit on, so the twin is the same code and 1:1
by construction.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `Loader` | `svg` | none | the consumer's | none |

## Props

The DS `LoaderProps`, unchanged: `type` (`'circle'`), `size` (`'xl'`), `color`, `background`
(`true`, `circle` only), `data-testid`. Like the DS, it takes no other attributes and no `ref`: it
is not interactive and ships no label or live region, so a `role="status"` element around it
announces the wait.

## Migration from `components/Loader`

None: the same component.
