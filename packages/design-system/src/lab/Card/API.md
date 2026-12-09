# Lab Card — API sketch

DS `Card`, `CardHeader`, `CardTitle`, `CardContent`, `CardFooter` and `cardVariants`, re-exported
unchanged (`index.ts`). A card is a `div` (or the `asChild` child) with CVA classes; a handler makes
it focusable (`tabIndex=0`) and delegates its click, skipping clicks on a control inside it or on a
`[data-ds-suppress-parent-click]` node. No Ark or Zag import, no behaviors primitive to sit on.

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `Card` | `div`, or the `asChild` child | `card` | the consumer's |
| `CardHeader` | `div`, or the `asChild` child | `card-header` | `--header` |
| `CardTitle` | `div` | `card-title` | `--title` |
| `CardContent` | `div`, or the `asChild` child | `card-content` | `--content` |
| `CardFooter` | `div` | `card-footer` | `--footer` |

## Props

The DS's, unchanged: `Card` takes `color` (`'primary' | 'secondary'`), `disabled`
(`aria-disabled`, no handler, `pointer-events-none`) and `asChild`; `CardTitle` takes `icon`.

## Differences from DS

None.

## Migration

None: import from the lab path instead of `components/Card`.
