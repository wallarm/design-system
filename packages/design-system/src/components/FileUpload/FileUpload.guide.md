---
examples: [ButtonTrigger, InField, Multiple, WithDescription, Uploading, Validation, ReadOnly, StoredFile]
---

## About

FileUpload attaches files to a form. The user drops them on a dashed area or picks them with a button, and the component checks type, size and count before it accepts anything. Each accepted file becomes a row with Replace and Delete.

Picking never uploads. The files go with the form when it is saved. Sending is your code: mark a row `loading` while its file travels, and the picker locks until it is done.

| Option | What it gives |
| --- | --- |
| `FileUploadDropzone` or `FileUploadTrigger` | A large drop area, or a compact "Select file" button |
| `maxFiles` | One file by default, where a new pick replaces it; more than one stacks rows |
| `accept`, `maxFileSize`, `minFileSize`, `validate` | Checks that run on pick, drop and replace |
| `disabled`, `readOnly` | Nothing responds, or the picker, Replace and Delete are removed |

## Anatomy

| Element | Description |
| --- | --- |
| `FileUploadDropzone` or `FileUploadTrigger` | Required. The picker: the dashed drop area, or the "Select file" button for tight layouts. |
| `FileUploadError` | Optional. The message for a refused file, naming the file and the rule. |
| `FileUploadItemGroup` with `FileUploadItem` | Optional. The list of chosen files, one row a file: icon, name, an optional second line. |
| `FileUploadItemReplaceTrigger`, `FileUploadItemDeleteTrigger` | Optional. Swap or remove the file in a row. |
| `FileUploadItemAction` | Optional. Your own row action, such as Download. |

## Best practices

- Do: Use for attaching files that are saved with a form: a module, a certificate, a rule file.
- Do: Use the drop area when attaching is the main task, and the button when a 96px area would crowd the form.
- Do: Wrap it in `Field`. The label names the picker and the description carries the format and the size limit.
- Do: Always include `FileUploadError`, so a refused file says which rule it broke.
- Don't: Build a separate picker for a profile photo. Make the `Avatar` itself the trigger, and frame the picture with `ImageCropper`.
- Don't: Use `disabled` for a saved file the user may only view or download. Use `readOnly` instead.

### Say the format and the limit before the pick

The label and description of `Field` tell the user what will be accepted.

```dodont
do: LimitsUpFront | The format and the size limit are known before the file dialog opens.
dont: LimitsHidden | The user learns the rules only from the error after a refused file.
```

## Content

- Replace the default text of the drop area when you can name the file: "Choose a .wasm module or drop it here".
- A row's second line is for size or status: "32 KB · uploads when you save".
- The built-in error names the file and the rule it broke. Override it only to add what to do next.

## Accessibility

FileUpload works from the keyboard: the picker and every row action are buttons.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to the picker, then through the actions of each row |
| [[Enter]] or [[Space]] on the picker | Opens the file dialog |

### Focus

- After a file is removed, focus moves to the next row, else the previous one, else back to the picker.
- A blocked picker (disabled, a row loading, or the file limit reached) cannot be focused or clicked.

### Screen readers

- The drop area is announced as a button, named by the `Field` label and its own text.
- Replace and Delete carry the file name: "Replace policy.wasm", "Delete policy.wasm". While a row is loading, Delete becomes "Cancel upload".
- A refused file is announced at once as an alert, and the picker points to that message.

### Your part

- Do: Give the picker a label through `Field`, or an `aria-label` on the drop area.
- Do: Give every `FileUploadItemAction` an `aria-label` with the file name: "Download policy.wasm". It also becomes the tooltip.
- Do: Stop the request yourself when "Cancel upload" is pressed. The component only removes the row.
- Don't: Put the format and the size limit only in the error. Say them in the `Field` description.

## Related

- `Field`: the label, description and form-level error around the picker.
- `Avatar`: pick a photo by clicking the avatar.
- `ImageCropper`: frame and resize a picked image before saving.
- [Create and edit forms](/patterns/create-edit-forms): where the picker sits in a form.
