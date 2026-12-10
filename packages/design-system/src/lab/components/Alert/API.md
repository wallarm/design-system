# Lab Alert — API sketch

`components/Alert` with no Ark. `Alert`, `AlertContent`, `AlertControls`, `AlertIcon` and the width
constants are the DS files, re-exported (divs and an icon). `AlertClose`, `AlertTitle` and
`AlertDescription` are DS copies on the lab Button, Tooltip and OverflowTooltip, since the DS ones
reach Ark through its Tooltip. Same props, markup and classes, so 1:1.

## Parts

| Part | Element | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Alert` | `div` (`ref`), `data-color` | `alert` | none | the consumer's |
| `AlertIcon` | `div` around the color's icon (or `icon`) | none | none | `{testId}--icon` |
| `AlertContent` | `div` | none | none | `{testId}--content` |
| `AlertTitle`, `AlertDescription` | `Text` (`p`), the lab OverflowTooltip trigger | none | none | `{testId}--title`, `{testId}--description` |
| `AlertControls` | `div` | none | `alert-controls` | `{testId}--controls` |
| `AlertClose` | lab `Button` (ghost, neutral, small), `aria-label='close'`, "Close" lab Tooltip | `button` | `button` (the primitive's) | `{testId}--close` |

## Migration from `components/Alert`

None: the same API and markup. What changes comes from the lab Button, Tooltip and OverflowTooltip
(`MIGRATION.md` → `button-api`, `tooltip-api`, `overflow-tooltip-api`): the close button is the lab
Button, and a clamped title or description opens its tooltip on the first hover. The close button
is `type="button"` (the lab Tooltip trigger sets it), so inside a `<form>` it no longer submits; the
DS one had no `type` and submitted.
