# Lab Copyable — API sketch

DS `Copyable` (with `CopyableIcon`, `CopyableLabel`, `useCopyable`) on the behaviors copy
behavior (`useCopy`, `createCopy`) and the lab Tooltip, with the same API. It renders no element
of its own: the click goes on its child through the behaviors `Slot`.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Copyable` | none: the child, with the click merged in | the child's | the child's | the child's |
| `CopyableIcon` | `svg` (`Copy`, then `Check`) | — | the icon's | the consumer's |
| `CopyableLabel` | `span` (both labels stacked in one grid cell) | — | `copyable-label` | — |

## Props

The DS's, unchanged: `text` (string or a function read at the click), `tooltip`
(`true`, a string, or `{ idle, copied }`), `onCopied`, `resetDelay` (default 2000).

## Behavior

- A click writes the text (Clipboard API, `execCommand` fallback: `copyText`), calls `onCopied`,
  and holds `copied` for `resetDelay`; a click meanwhile restarts the timer.
- With `tooltip`, the tooltip says "Copied" and stays open for `resetDelay` (`closeOnPointerDown`
  off); a press anywhere after that frame closes it early.

## Differences from DS

| DS | Lab |
| --- | --- |
| Without a tooltip a screen reader hears nothing: only the icon or the label changes | It announces "Copied" (`createCopy`'s `announcement`); with a tooltip, the tooltip says it and nothing is announced |
| `useCopyToClipboard` (a DS hook) | the behaviors `useCopy`, which any button can use |

No migration: the API is the DS's.
