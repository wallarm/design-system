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
| `InlineEditSelect` | the lab `Select` root (`defaultOpen`; commits on close); children are lab Select parts | the Select's | the Select's | the ambient one, passed on (`--button`, `--content--option`) |
| `InlineEditDate`, `InlineEditDateTime` | the lab `Calendar` root (`defaultOpen`; `closeOnSelect`, or `showTime` and `closeOnSelect={false}`; commits on close); children are lab Calendar parts | the Calendar's | the Calendar's | the ambient one (`--trigger`, `--content`, `--day`) |
| `InlineEditTime` | the lab TimeInput (`size='inline-edit'`, `showIcon={false}`, the time list on; commits on blur) | `group` of `spinbutton`s | `date-input` | `--input` |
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
| `InlineEditDate`, `InlineEditDateTime`, `InlineEditTime` values are `DateValue` / `TimeValue`; a `DateInput` trigger needs `toReactAriaDateValue` / `toCalendarDateValue` / `withMinuteGranularity` (`dateValueCast.ts`) | ISO strings or `null` (`'YYYY-MM-DD'`, `'YYYY-MM-DDTHH:mm'`, `'HH:mm'`), the lab DateInput's own: the trigger takes the draft as is (`value`, `onValueChange`), and the helpers are gone — `MIGRATION.md` → `inline-edit-api` #4 |
| `InlineEditSelect` is the Ark Select (single value `string[]`) | the lab Select, whose single value is `string \| null`; the draft and `onValueCommit` stay `string[]`, as DS. `collection` is the lab's `createListCollection` — `inline-edit-api` #5 |
| A trigger `DateInput` with `useTestId('input')` is the only `{id}--input` | the lab `CalendarInputHeader`'s DateInput takes `{id}--input` from the cascade too (DS's has no test id), so `InlineEditDateTime` with a header has two; the trigger's is the one inside `{id}--control` (the header is portaled) |
| Escape on the trigger of an open calendar: zag's layer took it first, the calendar closed and committed | the same, by `InlineEditControl` leaving Escape to the popup while a trigger inside is `aria-expanded` (the kernel's layer answers it at the document) |
| `InlineEditNumber`'s `NumberInput` takes a string | the lab NumberInput takes a number; the editor keeps the DS string draft |
