# Lab Indicator — API sketch

The DS `Indicator` (`components/Indicator`), re-exported: a styled `span` with no Ark, no behavior
and no behaviors primitive to sit on, so the twin is the same code and 1:1 by construction.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `Indicator` | `span` | `indicator` | the consumer's | none |

## Props

The DS `IndicatorProps`, unchanged: `size` (`'sm'`), `color` (`'info'`), every `span` attribute,
`ref`, `data-testid`.

## Migration from `components/Indicator`

None: the same component.
