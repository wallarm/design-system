# Lab FileUpload — API sketch

DS `FileUpload` on the behaviors `fileInput` primitive (UI SDK mechanics, Zag results: R73), with
the DS logic of `components/FileUpload/FileUpload.tsx` (upload lock, single-mode edited-file
replace, page drop guard, component drag swallowing, multi-mode Replace, focus after Delete) as lab
code. Styled with the DS classes (`components/FileUpload/classes.ts`, imported). The DS `types.ts`
(`FileUploadLimits`, `FileUploadItemFile`), `useFilePreviewUrl` and the Ark-free
`lib/{accept,formatFileSize,setInputFiles}` are imported; `lib/checkFile.ts` is a lab copy on the
kernel `acceptsFile` (R74), and `lib/formatRejection.ts` a lab copy keyed by kernel reason (R208).
Row tooltips are the lab Tooltip and the lab OverflowTooltip (R75). No Ark/Zag type or import.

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

## ARIA

No APG pattern, so no `checkPattern` (a `role=button` dropzone, a native file input and native
buttons):

- The Dropzone is `role="button"` with `tabindex=0`, Ark's `aria-label="dropzone"` and the
  `aria-labelledby` below; blocked (disabled, a loading row, or at `maxFiles`), it is
  `aria-disabled="true"` with no tabindex. Read-only renders no Dropzone at all, as in the DS.
- The hidden input is `aria-hidden="true"` and `tabindex=-1`; the label `for` and the Field
  description reach it.
- The pickers (Dropzone, Trigger) are `aria-describedby` their own `aria-describedby` and, while
  rejections show, `FileUploadError` (`role="alert"`).
- A loading row is `aria-busy="true"`. The row buttons are named `Replace <name>`, `Delete <name>`
  (`Cancel upload` while loading) or the consumer's `aria-label`.

## Behavior (R73: UI SDK mechanics, Zag results)

- Click, Enter and Space on the Dropzone open the picker, but not from an interactive element
  inside it; Enter and Space act on keydown, which is prevented, so Space does not scroll.
- The hidden input is cleared on click, so the same file can be picked again, and after every
  pick it holds the accepted files only (through `DataTransfer`).
- Rules run in Zag's order: type (`acceptsFile`: a case-insensitive extension, an exact or
  wildcard MIME, a MIME guessed from the extension for a typeless file, `application/x-moz-file`;
  `*/*` matches nothing), size, duplicate (`name + size + type`), then `validate`. `maxFiles`
  defaults to 1: a new pick replaces the held file, and a batch past `maxFiles` is rejected whole
  (`too-many-files`).
- A drop reads `dataTransfer.files` (no folders). `dragover` and `drop` are prevented with
  `dropEffect="copy"` while drops are on; the root shows `data-dragging`.
- `onFileReject` fires after `onValueChange`. A single-mode duplicate (`file-exists`) is not
  reported, as DS.
- Multi-mode Replace checks the new file with the lab `lib/checkFile.ts` (R74) first and keeps the
  original when it fails.
- Not ported (not in the oracle): UI SDK's row roving and Backspace remove, paste, folder reading,
  drag accept / reject status and change announcements.

## Props

`FileUploadProps`: `value`, `defaultValue`, `onValueChange`, `onFileReject`, `accept`, `maxFiles`
(default 1), `maxFileSize`, `minFileSize`, `validate`, `name`, `form`, `required`, `disabled`,
`readOnly`, `invalid`, `allowDrop` (default true), `children`, `ref` and the `div` props
(`onDragOver` / `onDrop` are composed).

```ts
onValueChange?: (files: File[], details: FileUploadValueChangeDetails) => void;
// cancelable: details.cancel() keeps the files; reason 'picker' | 'drop' | 'remove-press' | 'reset' | 'imperative'
onFileReject?: (rejections: FileUploadRejection[], details: FileUploadFileRejectDetails) => void;
// a notification { reason: 'picker' | 'drop' | 'imperative', event? }; a rejected Replace reports 'picker'
interface FileUploadRejection { file: File; reasons: FileUploadRejectionReason[] }
// FileUploadRejectionReason: the kernel's 'file-type' | 'file-too-large' | 'file-too-small' |
// 'too-many-files' | 'file-exists', or a validate() string (shown verbatim)
```

The rejection shape is the kernel's, passed through (R208). `FileUploadError` renders the DS
messages for each reason (`children?: (rejection, reason) => ReactNode` overrides them).
`FileUploadTrigger`, `FileUploadItemAction`, `FileUploadItemDeleteTrigger` and
`FileUploadItemReplaceTrigger` take DS Button's props without `as` (`asChild` stays, R223).

## In a lab Field

- `disabled ?? field.disabled`, `readOnly ?? field.readOnly`, `required ?? field.required`;
  `invalid = invalid || field.invalid` (DS's OR).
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

## DS / Ark / Zag bugs not copied, and other differences (none visible in the ported tests)

| DS / Ark / Zag | Lab |
| --- | --- |
| A pick that is partly rejected stays whole in `input.files`, so a form submits the rejected files (U4) | The hidden input is rewritten from the accepted list after every pick |
| Zag compares files by name, size and type, so an edited file with the same three is not reported or written; the DS re-reports it (`commitFiles`) | The kernel compares by identity: `commitFiles` is `setFiles` |
| Zag writes the hidden input only on a change; the DS writes `defaultValue` in a mount effect | The kernel writes it when the input binds |
| Zag opens the picker in a later frame | It opens in the same task (the user activation holds) |
| OverflowTooltip measures on pointerenter, after its tooltip has ignored that enter: the first hover shows nothing (U7) | It measures as the tooltip opens; the first hover counts |
| OverflowTooltip measures only its trigger | It measures the trigger and every element inside it, as the DS story `NestedElements` promises (a scroll box inside the trigger then also opens it) |
| A dropped folder is read through `webkitGetAsEntry` | Not read (R73): a drop takes `dataTransfer.files` |
| The row name and row action tooltip triggers have no `type`, so a row button in a form is a submit button | The lab Tooltip trigger sets `type="button"` on a `button` host only, so the name `span` gets none (R127) |

## Migration (`MIGRATION.md` → `file-upload-api`)

| Today | Lab |
| --- | --- |
| `import { FileUpload, FileUploadDropzone, … } from '@wallarm-org/design-system'` | the same names from the lab FileUpload |
| `error` | `invalid` (#1) |
| `rejection.errors` (Zag codes), `FileUploadErrorCode` | `rejection.reasons` (kernel reasons), `FileUploadRejectionReason` (#2) |
| `as` on `FileUploadTrigger` / `FileUploadItemAction` / `FileUploadItemDeleteTrigger` / `FileUploadItemReplaceTrigger` | removed; `asChild` (#3) |
| `onValueChange(files)`, `onFileReject(rejections)` | the same, plus a `details` argument |
| `fileUpload*Variants`, `useFilePreviewUrl`, `FileUploadItemFile` | the same exports (the DS ones, re-exported) |
| DS `Field` around it (Ark's) | the lab `Field`: the hidden input takes the control id and description, the Dropzone the label |
| a partly rejected pick submitted whole by a form | only the accepted files are submitted |
| `data-scope` / `data-part`, Zag ids | gone; the `data-slot`s are the DS ones |
