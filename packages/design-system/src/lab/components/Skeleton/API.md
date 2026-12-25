# Lab Skeleton — API sketch

The DS `Skeleton` (`components/Skeleton`), re-exported: an `aria-hidden` `div` with the
`shimmer-block` shimmer, no Ark, no behavior and no behaviors primitive to sit on, so the twin is
the same code and 1:1 by construction.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `Skeleton` | `div` (`aria-hidden`) | `skeleton` | the consumer's | none |

## Props

The DS `SkeletonProps`, unchanged: either `width` and `height` (`${number}px` / `${number}%`) for a
standalone box, or `children` to take the content's box; `loading` (`true`; `false` renders the
children alone), `transparent` (`true`), `rounded` (`6`), every `div` attribute, `ref`,
`data-testid`. The shimmer stops under `prefers-reduced-motion` and `forced-colors` (`theme/utilities/shimmer.css`).

## Migration from `components/Skeleton`

None: the same component.
