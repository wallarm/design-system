# Lab Overlay — API sketch

The DS `Overlay` (`components/Overlay`), re-exported: the house scrim, a fixed `div` with no Ark,
no behavior and no behaviors primitive to sit on, so the twin is the same code and 1:1 by
construction. The lab Dialog, Drawer and Tour draw their own backdrop from the same
`overlayClassNames`.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `Overlay` | `div` | none | the consumer's | none |

## Props

The DS props, unchanged: every `div` attribute but `className` (the look is fixed), `ref` and
`data-testid`. Its fade keys off a `data-state` the parent sets. It is presentation only: no focus
trap, no click-to-dismiss, no scroll lock.

## Migration from `components/Overlay`

None: the same component.
