# Lab UtilityPage — API sketch

The DS `UtilityPage` (`components/UtilityPage`), re-exported: a whole-screen card on the DS
`AnimatedBackground` with the DS `Logo`. No Ark, no behavior and no behaviors primitive to sit on, so
the twin is the same code and 1:1 by construction. The actions (`children`) are the consumer's; the
lab stories pass lab `Button`s.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `UtilityPage` | `div` (the `AnimatedBackground` root) | `utility-page` | the consumer's | none |

## Props

The DS `UtilityPageProps`, unchanged: `title`, `subtitle`, `description`, `children`, every `div`
attribute, `ref`, `data-testid`.

## Migration from `components/UtilityPage`

None: the same component.
