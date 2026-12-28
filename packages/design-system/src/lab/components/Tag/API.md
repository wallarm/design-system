# Lab Tag — API sketch

DS `Tag` and `TagClose`, re-exported (`components/Tag`: a focusable `div`, or the `asChild` child
through Radix `Slot`, and a native `button`). No Ark, no behaviors primitive: a chip that is only
tabbable and clickable, and a remove button, have no role, keys or state for one to own. The same
files are the twin, so look, markup and props are the DS's by construction.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Tag` | `div` (or the `asChild` child), `tabIndex` 0, -1 when `disabled` | — | `tag` | the consumer's, else the inherited one |
| `TagClose` | `button type=button`, `aria-label="Remove tag"` | button | `tag-close` | `{tag}--close` |

## Props

The DS's, unchanged: `Tag` `size` (`medium` / `large`), `disabled`, `asChild`, plus native `div`
attributes; `onClick` skips a click that starts on a nested button or link (so `TagClose` does not
also fire it). `TagClose` takes native `button` attributes; its default child is the `X` icon.

## Differences from DS

None. The Selectable story's `SelectButtonTag` triggers are the lab Select (on the lab
`createListCollection`), which renders this same Tag.
