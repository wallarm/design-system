---
examples: [NumberEditor, TextareaEditor, SelectEditor, TagsEditor, DateEditor, States, Async, NonEditable, ConfirmCommit]
---

## About

InlineEdit turns a value on a details view into its own editor. The user clicks the value, changes it and saves, with no form and no Edit button. It is for correcting one field at a time: a name, a due date.

It lives inside the value of an `Attribute`, which keeps the row at the same height in both states. You compose it from a preview, a control and one editor.

| Option | What it gives |
| --- | --- |
| `onValueCommit` | The save. Return a promise and the field waits for it: a check on success, the error on failure |
| `submitMode` | What saves: Enter and leaving the field by default (`both`), or only one of them |
| `onBeforeValueCommit` | A gate before the save, for a change that needs a confirmation |
| `readOnly` | The value as plain text, with nothing to click |
| `disabled` | The value shown, editing switched off |

## Anatomy

| Element | Description |
| --- | --- |
| `InlineEditPreview` | Required. The value as text. Hover shows a pencil and an "Edit" tooltip. |
| `InlineEditControl` | Required. Holds the editor and adds small Save and Discard buttons under it. |
| `InlineEditInput`, `InlineEditNumber`, `InlineEditTextarea` | One editor is required. A line of text, a number, several lines. |
| `InlineEditSelect` | A pick from a list, one or many, built from `Select` parts. |
| `InlineEditDate`, `InlineEditDateTime`, `InlineEditTime` | A date, a date with a time, a time of day. |
| `InlineEditError` | Optional. The message when a save fails. |

## Best practices

- Do: Use for a single value the user corrects on the spot and that is saved by itself.
- Do: Host it in an `Attribute`, so the label is in place and the row does not jump.
- Do: Return the promise of the save from `onValueCommit`. A failed save then keeps the user's text in the editor.
- Do: Add `InlineEditError` wherever a save can fail.
- Don't: Use when several values change together. Use a form instead: see Create and edit forms.
- Don't: Use `onBeforeValueCommit` for validation. It is for a change that needs a confirmation in a `Dialog`.
- Don't: Use as a form field. Use `Input` in a `Field` instead.

## Content

- The preview shows the value as the rest of the page would: the same date format, the same `Tag`.
- An empty value still needs something to click: "Add description", not a blank row.
- The error says what happened and what to do: "Name is already taken. Choose another".

## Accessibility

InlineEdit works from the keyboard: the value is a button, and the editor saves and cancels by key.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the value |
| [[Enter]] or [[Space]] on the value | Starts editing |
| [[Enter]] | Saves. In a multi-line editor it adds a line, and [[Ctrl]] [[Enter]] or [[Cmd]] [[Enter]] saves |
| [[Esc]] | Discards the change and returns to reading |
| [[Tab]] while editing | Leaves the editor, which saves by default |

### Focus

- Starting an edit moves focus into the editor and selects the text, so typing replaces it.
- The value has a 3px focus ring.
- The Save and Discard buttons under the editor are for the pointer and are skipped by [[Tab]].

### Screen readers

- An editable value is announced as a button, and its text is the value itself. A read-only or disabled value is plain text.
- The small buttons are named "Save" and "Cancel".
- The editor has no label of its own.

### Your part

- Do: Give the editor an `aria-label` that repeats the attribute's label: "Name".
- Don't: Rely on the pencil alone to say a value is editable. It shows only on hover and focus.
- Don't: Use `disabled` for a value this user may never change. Use `readOnly`, which reads as plain text.

## Related

- `Attribute`: the label and value row that hosts it.
- `Input`: for a field in a form.
- [Create and edit forms](/patterns/create-edit-forms): when several values are edited together.
- [Confirmation dialogs](/patterns/confirmation-dialogs): for the change that needs a second yes.
