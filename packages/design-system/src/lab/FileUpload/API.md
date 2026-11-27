# Lab FileUpload — API sketch

DS `FileUpload` on the behaviors `fileInput` primitive (UI SDK mechanics, Zag results: R73), with
the DS logic of `components/FileUpload/FileUpload.tsx` (upload lock, single-mode edited-file
replace, page drop guard, component drag swallowing, multi-mode Replace, focus after Delete) as lab
code. Styled with the DS classes (`components/FileUpload/classes.ts`, imported). The DS `types.ts`,
`useFilePreviewUrl` and the Ark-free `lib/{accept,formatFileSize,formatRejection,setInputFiles}`
are imported; `lib/checkFile.ts` is a lab copy on the kernel `acceptsFile` (R74). Row tooltips are
the lab Tooltip and the lab OverflowTooltip (R75). No Ark/Zag type or import.

## Parts

The same exports, props, `data-slot`s and test-id slots as `components/FileUpload/index.ts`:

| Part | Element | `data-slot` | Test id |
| --- | --- | --- | --- |
| `FileUpload` | `div` (rest props, `ref`; `data-disabled`, `data-readonly`, `data-dragging`) | `file-upload` | own `data-testid` only (an inherited one cascades) |
| hidden input | `input type=file`, visually hidden, `aria-hidden` | `file-upload-hidden-input` | `{id}--hidden-input` |
| `FileUploadDropzone` | `div role=button` | `file-upload-dropzone` | `{base}--dropzone` |
| `FileUploadTrigger` | DS `Button` (or the `asChild` child) | `file-upload-trigger` | `{base}--trigger` |
| `FileUploadError` | `div role=alert` | `file-upload-error` | `{base}--rejections` |
| `FileUploadItemGroup` | `ul` | `file-upload-item-group` | `{base}--item-group` |
| `FileUploadItem` | `li` | `file-upload-item` (+ `-name`, `-description`, `-actions`) | `{base}--item`, `--item-name`, `--item-description` |
| `FileUploadItemReplaceTrigger` | ghost `Button` + Tooltip (multi mode: a hidden `input`) | `file-upload-item-replace-trigger` (`-replace-input`) | `--item-replace-trigger` (`--tooltip`), `--item-replace-input` |
| `FileUploadItemDeleteTrigger` | ghost `Button` + Tooltip | `file-upload-item-delete-trigger` | `--item-delete-trigger` (`--tooltip`) |
| `FileUploadItemAction` | ghost `Button` (+ Tooltip with a string `aria-label`) | `file-upload-item-action` | `--item-action` (`--tooltip`) |

The kernel primitive is named `file-upload` (Zag's scope) and its input slot `hidden-input` (Zag's
part), so the kernel's `data-slot`s are the DS ones. The Dropzone keeps Ark's `aria-label="dropzone"`;
its `aria-labelledby` (below) names it.

## Props

`FileUploadProps` is the DS's: `value`, `defaultValue`, `onValueChange(files)`,
`onFileReject(rejections)`, `accept`, `maxFiles` (default 1), `maxFileSize`, `minFileSize`,
`validate`, `name`, `required`, `disabled`, `readOnly`, `error`, `allowDrop` (default true),
`children`, `ref` and the `div` props (`onDragOver` / `onDrop` are composed). Rejections carry the
DS codes; the kernel's reasons map one to one (R73): `file-type` → `FILE_INVALID_TYPE`,
`file-too-large` → `FILE_TOO_LARGE`, `file-too-small` → `FILE_TOO_SMALL`, `too-many-files` →
`TOO_MANY_FILES`, `file-exists` → `FILE_EXISTS`; a `validate` string passes through.

## In a lab Field

- `disabled ?? field.disabled`, `readOnly ?? field.readOnly`, `required ?? field.required`;
  `invalid = error || field.invalid` (DS's OR).
- The hidden input is the Field's control part: it takes the control id (the `FieldLabel`'s `for`,
  so a label click opens the picker; it is canceled while the picker is blocked) and
  `aria-describedby` (the mounted `FieldDescription`).
- The Dropzone's `aria-labelledby` is the `FieldLabel` (while one is mounted) plus its own text,
  unless the consumer names it.

## Blocked pickers

Disabled, a loading row (the upload lock) or multiple mode at `maxFiles` block the Dropzone and the
Trigger. The Dropzone passes the kernel `disableClick` part prop (Zag's `getDropzoneProps({
disableClick })`): no Tab stop, no picker on click / Enter / Space; it keeps `role=button` with
`aria-disabled` and `data-disabled`. Drops are off through the root `allowDrop`.

## Differences from DS (none visible in the ported tests)

| DS / Ark / Zag | Lab |
| --- | --- |
| A pick that is partly rejected stays whole in `input.files`, so a form submits the rejected files (U4) | The hidden input is rewritten from the accepted list after every pick |
| Zag compares files by name, size and type, so an edited file with the same three is not reported or written; the DS re-reports it (`commitFiles`) | The kernel compares by identity: `commitFiles` is `setFiles` |
| Zag writes the hidden input only on a change; the DS writes `defaultValue` in a mount effect | The kernel writes it when the input binds |
| Zag opens the picker in a later frame | It opens in the same task (the user activation holds) |
| OverflowTooltip measures on pointerenter, after its tooltip has ignored that enter: the first hover shows nothing (U7) | It measures as the tooltip opens; the first hover counts |
| A dropped folder is read through `webkitGetAsEntry` | Not read (R73): a drop takes `dataTransfer.files` |
| The row name and row action tooltip triggers have no `type`, so a row button in a form is a submit button | The lab Tooltip trigger sets `type="button"` (inert on the name `span`) |
