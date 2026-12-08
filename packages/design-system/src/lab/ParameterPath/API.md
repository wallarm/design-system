# Lab ParameterPath — API sketch

DS `ParameterPath` on the behaviors `bindOverflowFit` (`from: 'middle'`, `keep`, a 1px
tolerance) and the lab Tooltip, with the same API. The presentational parts (method, segment,
chevron, encoding, "…", the visible row) are DS's own files.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `ParameterPath` | `div` (the root, `w-full`), the visible row and a hidden measuring row inside | `button` when it folds and is `expandable` | `parameter-path` | the consumer's; `--segment-N`, `--ellipsis` inside |

## Props

The DS's, unchanged: `method`, `segments`, `encoding`, `attack`, `expandable`, `expanded`,
`defaultExpanded`, `onExpandedChange`, `copyFormat` (default `formatAsFilter`).

## Behavior

- The measuring row holds the method and the encoding (`keep`), each segment with the chevron
  before it (the items), and a chevron with "…" (the overflow part). `bindOverflowFit` folds the
  middle when the row doesn't fit; as DS, a folded path always shows first … last, never folds
  two segments, and stays whole when folding wouldn't make it narrower (AS-1205).
- Folded, it has a tooltip with the full path. `expandable` makes it a `role="button"` with
  `aria-expanded` that opens on click, Enter or Space; a click that ends a text selection
  doesn't toggle.
- Copying writes `copyFormat`'s text (a filter query), not the text on screen.

## Differences from DS

| DS | Lab |
| --- | --- |
| Widths from `getBoundingClientRect` in a layout effect, on `useContainerWidth` | ResizeObserver sizes, decided in the next frame; a hidden row keeps its last decision |
| The DS (Ark) Tooltip | the lab Tooltip |

No migration: the API is the DS's.
