# Lab Logo — API sketch

The DS `Logo` (`components/Logo`), re-exported: a static `svg` with no Ark, no behavior and no
behaviors primitive to sit on, so the twin is the same code and 1:1 by construction.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `Logo` | `svg` | `logo` | the consumer's | none |

## Props

The DS `LogoProps`, unchanged: `type` (`'full'`), `color` (`'default'`), `size` (`'lg'`), every
`svg` attribute, `ref`, `data-testid`. Types `LogoSize`, `LogoStyle`, `LogoType`.

## Migration from `components/Logo`

None: the same component.
