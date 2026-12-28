# Lab AnimatedBackground — API sketch

The DS `AnimatedBackground` (`components/AnimatedBackground`), re-exported: the decorative backdrop
(`pixel`, a canvas dot-grid sweep with the `game` easter egg; `blur`, a CSS mesh gradient). No Ark,
no behavior and no behaviors primitive to sit on, so the twin is the same code and 1:1 by
construction. `PixelBackground` and `BlurBackground` come along, as in the DS index.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `AnimatedBackground` (`pixel`) | `canvas`, or a `div` around it with children | `pixel-background` | the consumer's | none |
| `AnimatedBackground` (`blur`) | `div` | `blur-background` | the consumer's | none |

## Props

The DS `AnimatedBackgroundProps`, unchanged: `variant` (`'pixel'`), then per variant `game`,
`excludeCardSize` (pixel) or `palette` (blur), `children`, every `div` attribute, `ref`,
`data-testid`. It is `aria-hidden` and lets the pointer through, but for a running pixel `game`.

## Migration from `components/AnimatedBackground`

None: the same component.
