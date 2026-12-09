# Lab CodeSnippet — API sketch

Only `InlineCodeSnippet`, the DS file on the behaviors `Slot` and the lab `Copyable` (so the
behaviors copy and the lab Tooltip), with the same API and look. No Ark/Zag type or import.

The block `CodeSnippet` (`CodeSnippetRoot`, tabs, header actions, copy / wrap / fullscreen buttons,
folds, syntax adapters) has no lab twin: it shares almost nothing with the inline variant, and its
tabs, tooltips and fullscreen dialog are Ark's. Its e2e scenarios are exempt in
`coverageExemptions.ts`.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `InlineCodeSnippet` | `code` (or the `asChild` child), with the copy click merged in; the lab `TooltipTrigger` when `copyable` | — | `inline-code-snippet` | the consumer's |

## Props

The DS's, unchanged: `code`, `size` (`sm`, `md`, `lg`, `inherit`), `asChild`, `copyable` (default
`true`), the `code` element's attributes.

## Differences from DS

None in the API; the copy and its tooltip are the lab Copyable's (`../Copyable/API.md`).
