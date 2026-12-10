# Lab EditableCell — API sketch

DS `EditableTextCell` and `EditableSelectCell` (`components/Table/EditableCell`) with the same API
and look. The text cell runs on the behaviors `createInlineEdit` (through `useInlineEdit` from
`@wallarm-org/behaviors/react`): the behavior owns the session (the input's keys and blur); the
cell keeps the DS start keys (Enter, Space) and focus handling. The select cell is the lab Select with the cell as the kernel's `trigger`
slot. The DS's own tests run on the twin (`EditableCell.ds.test.tsx`, only the
`captureAnalyticsClicks` import path changed).

The cells own a whole body cell, as in the DS: they work in any `<td>` that gets
`EDITABLE_CELL_COLUMN_META.cellClassName` (`h-[1px] p-0`), a DS Table column's `meta` or a plain
table. The lab has no Table twin; the story uses a plain `<table>`.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `EditableTextCell` | `div` (persistent; holds the `input` while editing) | `button` at rest, none while editing | `editable-text-cell` | the consumer's; `--input` on the editor |
| `EditableSelectCell` | the trigger `div` (the kernel `select` `trigger` slot with `tabStop: false`, renamed; no `tabindex`, as the DS; a close leaves focus on the body), in the lab Select root and control | `combobox` | `editable-select-cell` (root `select`, control `select-control`) | the consumer's on the Select root, as the DS |
| `editableCellVariants`, `EDITABLE_CELL_COLUMN_META` | re-exported from `components/Table/EditableCell` (no Ark in them) | — | — | — |

## Props

The DS's: `value`, `onCommit` (text: only a changed value, on Enter or blur; select: the picked
value when it differs), `items`, `children` (the select's read view), `placeholder` (default
`'Select'`), `ref`, `data-testid`, and every `div` attribute and handler (a consumer `onClick` /
`onKeyDown` runs first, composed).

## Behavior mapping (`createInlineEdit` options)

| DS | Behavior |
| --- | --- |
| click / Enter / Space starts editing (only these; a consumer `preventDefault()` doesn't stop it) | `start` on click, Enter and Space (the cell's; not the behavior's `keydown`, which adds F2 and typing) |
| `autoFocus` + select-all on focus | `bindInput` (focus, select) |
| Enter commits, Escape reverts and bubbles (an enclosing Dialog closes too) | `inputKeydown`, `stopEscape: false`, `preventEscape: false` |
| focus stays on the body after Enter or Escape (the input unmounts) | `returnFocus: () => false` |
| a blur commits, Tab moves focus natively | `end('focus-out')`, `tab: 'native'` |
| no `onCommit` for an unchanged value | default `equals` (`Object.is`) |

## Differences from DS

Markup only: the behavior differences (focus back to the cell, F2 and typing, Escape stopped at the
input, a Tab stop on the select cell, a consumer `preventDefault()` stopping Enter) are gone, so
`MIGRATION.md` → `editable-cell-api` keeps only #4.

| DS | Lab |
| --- | --- |
| The select popup: Ark positioner `sameWidth` plus an inline `width: calc(var(--reference-width) + 16px)` | the same width as a class on the content (the kernel writes the positioner's `width` itself under `sameWidth`); the popup is the lab Select's (lab ScrollArea) |
| The select cell has no hidden form `<select>`; Ark markup (`data-scope`, `data-part`, `select:` ids) | the lab Select's hidden `<select>`, no Ark markup — #4 |
