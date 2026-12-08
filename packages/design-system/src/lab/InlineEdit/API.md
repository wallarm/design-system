# Lab InlineEdit — API sketch

DS `InlineEdit` on the behaviors `createInlineEdit` (through `useInlineEdit` from
`@wallarm-org/behaviors/react`), with the same API. The behavior owns the edit session: start,
the editor's keys, what a blur does (`submitOn`), the pending commit, cancel and where focus goes
back. The root keeps the DS state around it: the draft, the status, the guard, the saved timer.
The DS's own tests run unchanged on it (`*.ds.test.tsx`).

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `InlineEdit` | `div` | — | `inline-edit` | the consumer's |
| `InlineEditPreview` | `div` (under the lab Tooltip while editable) | `button` while editable | `inline-edit-preview` | `--preview` |
| `InlineEditPreviewValue`, `InlineEditPreviewIcon` | `span` | — | `inline-edit-preview-value`, `-icon` | `--preview-value`, `--preview-icon` |
| `InlineEditControl` | `div` (+ the Save/Cancel actions) | — | `inline-edit-control` | `--control` |
| `InlineEditInput`, `InlineEditTextarea`, `InlineEditNumber` | the lab Input, Textarea, NumberInput | `textbox` / `spinbutton` | theirs | `--input` |
| `InlineEditError` | `div` | — | `inline-edit-error` | `--error` |

## Props

The DS's: `value`/`defaultValue`/`onValueChange`, `onValueCommit` (a Promise shows loading, then
saved or the error), `onValueRevert`, `onBeforeValueCommit`, `edit`/`defaultEdit`/`onEditChange`,
`activationMode`, `submitMode`, `selectOnFocus`, `status`, `savedDuration`, `disabled`,
`readOnly`; `useInlineEdit()` and `useInlineEditSubmitMode()`. The context gains `keydown` and
`focusOut` (the behavior's handlers), which `InlineEditControl` calls, and names the failed
commit's message `errorMessage` (DS `error`, §10).

## Behavior mapping (`createInlineEdit` options)

| DS | Behavior |
| --- | --- |
| a commit even when unchanged | `commitUnchanged: true` |
| Enter submits, Cmd/Ctrl+Enter in a textarea | `submitKey` |
| `submitMode` (and an editor's override) | `submitOn`: under `enter` a blur cancels, under `none` it does nothing |
| Tab moves focus, the blur decides | `tab: 'native'` |
| Escape skipped once a popup inside took it, and not stopped | built in (`defaultPrevented`), `stopEscape: false` |
| a guard or a commit Promise holds the session | `commit` returns the Promise: `pending()`, a blur waits, a cancel drops its answer |
| `onValueRevert` | `onCancel` |
| a draft that isn't text | `draft` |

## Differences from DS

| DS | Lab |
| --- | --- |
| After Enter or Escape focus is left on the body | It goes back to the value (`returnFocus`, the preview), except under `activationMode='focus'` (it would start editing again) — `MIGRATION.md` → `inline-edit-api` |
| The "Edit" tooltip opens under the pointer (Ark `getAnchorRect`) | under the value (the lab Tooltip has no pointer anchor) |
| `InlineEditSelect`, `InlineEditDate`, `InlineEditDateTime`, `InlineEditTime` | not in the lab yet: they wait for the datePicker primitive and a select editor on the lab Select |
| `InlineEditNumber`'s `NumberInput` takes a string | the lab NumberInput takes a number; the editor keeps the DS string draft |
