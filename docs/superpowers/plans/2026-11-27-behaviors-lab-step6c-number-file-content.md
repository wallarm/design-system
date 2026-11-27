# Behaviors Lab step 6c (NumberInput, FileUpload, content level): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** three things, all wired to the lab Field from step 6b.
- A lab `NumberInput` on a kernel `numberInput` primitive. It behaves as DS `NumberInput` (Zag `number-input`) and uses UI SDK's mechanics and `Intl` number code.
- A lab `FileUpload` (9 parts) on a kernel `fileInput` primitive. It behaves as DS `FileUpload` (Zag `file-upload` plus the DS logic).
- The content level of kernel spec §6.5 in the `select` primitive and the lab Select: a level holding arbitrary content. Its story is a custom-range level with two lab Inputs.

**Architecture:**
- **Number text.** `text/number.ts` ports UI SDK `foundation/number/{format,parse}.ts` (`Intl.NumberFormat` and its parts). Steps reuse `primitives/slider/sliderValues.ts`, which gains two exports, so there is no second steps file.
- **Hold to repeat.** `behaviors/repeat.ts` ports the press-and-hold part of UI SDK `direct-manipulation/repeat.ts`.
- **`numberInput` primitive.** It ports UI SDK `number-input-api.ts` with Zag's keymap, timings and string value (R68).
- **File rules.** `behaviors/files.ts` ports UI SDK `foundation/forms/files.ts`.
- **`fileInput` primitive.** It ports UI SDK `file-input-api.ts` and `file-input-dropzone.ts` (picker, drop, the hidden input, validation). The DS-side logic in `components/FileUpload` (lock, single-mode replace, re-report, page drop guard, focus after Delete) moves onto it as lab code.
- **Content level.** It is a node kind in the `select` primitive: a `role=dialog` panel that the keymap leaves alone, and an opaque custom value kept beside the path.

**Tech stack:** as step 6b.

**Spec (binding):** `docs/superpowers/specs/2026-11-27-behaviors-lab-step6-design.md`, part **6b**, second half: `NumberInput`, `FileUpload`, the content level, and the Field stories `Basic` and `NumberInputs`. Step 6b (`docs/superpowers/plans/2026-11-27-behaviors-lab-step6b-field-inputs.md`) must be complete: this plan uses its lab Field, `useFieldControl`, `Input` and rulings R54–R66.

**Recon** (read the one your task names): `$SP/step6-recon/`:
- `inputs-ds.md` §5 (NumberInput: DOM, props, Zag behavior, classes, tests) and §6 (FileUpload: parts, Zag, DS logic, every test file);
- `uisdk.md` §2 (numberInput, fileInput: options, slots, behavior, foundation deps);
- `cascade-rest.md` (b): the content level's plug-in points in `selectPrimitive.ts`;
- kernel spec `docs/superpowers/specs/2026-11-15-behaviors-kernel-design.md` §6.5 ("A level can hold arbitrary content") and §10.2.

The ledger is `.superpowers/sdd/2026-11-27-behaviors-lab-step6c-number-file-content/progress.md`. Read the 6b ledger first.

## Rulings made while planning (spec §5 left them to the builder)

Each ruling that names a Task 1 row is a default. If Task 1 measures something else, the measured value wins and the task records the change in the ledger.

- **R67. Lab NumberInput API.**
  - It takes the DS props under their Ark names: `value` / `defaultValue` as `string` (default `'0'`, as DS), `min`, `max`, `step`, `largeStep`, `smallStep`, `allowMouseWheel`, `allowOverflow`, `clampValueOnBlur`, `focusInputOnChange`, `spinOnPress`, `formatOptions`, `locale`, `translations`, `inputMode`, `pattern`, `name`, `form`, `disabled`, `readOnly`, `required`, `error`, `size`, `data-testid` and `ref`.
  - The callbacks take the lab shape (step 1 §5.6):
    - `onValueChange(value: string, details: { valueAsNumber: number; reason; event?; cancel() })`;
    - `onValueCommit(value, { valueAsNumber, reason })`;
    - `onValueInvalid({ reason: 'rangeOverflow' | 'rangeUnderflow', value, valueAsNumber })`;
    - `onFocusChange(focused)`.
  - Ark's `ids`, `asChild`, `dir` and `className` are dropped; `API.md` lists them.
- **R68. Zag's behavior where UI SDK differs.** Task 1 rows N1–N14 confirm each item.
  - **Keymap:**
    - ArrowUp/Down step by `step`; Shift steps by `largeStep` and Ctrl/Meta by `smallStep` (Zag `getEventStepValue`).
    - Home/End jump to `min`/`max`, and are skipped with a modifier.
    - Enter commits.
    - Page keys and Alt as measured in N1. UI SDK's PageUp/PageDown and Alt+arrow are dropped unless Zag has them.
  - **Hold:** 300 ms, then every 50 ms (UI SDK's are 400/60).
  - **Value:** a string; empty text gives `valueAsNumber` NaN and drops `aria-valuenow` (UI SDK uses `null`).
  - **Overflow and clamp:** `allowOverflow` defaults to `false` and `clampValueOnBlur` to `!allowOverflow`. Clamping on step and spin is Zag's.
  - **Not built:** a scrub area and a scrub cursor (DS renders no `Scrubber`).
  - **Caret:** restored across a reformat, as Zag `cursor.mjs` (record and restore by distance from the end). UI SDK writes the text itself (`number-input.ts:402`); port that and pin Zag's caret positions in N7.
- **R69. No `@internationalized/number`.** `text/number.ts` ports UI SDK `format.ts` and `parse.ts` (`numberFormatter`, `formatNumber`, `parseNumber`, `isPartialNumber`).
  - It must parse what Task 1 row N8 types into the DS stories (`$1,000.50`, `12.5%`, `-3`, `1e3` as measured) to the value Zag gives.
  - A case where UI SDK's parser disagrees with Zag is fixed toward Zag and pinned by a test.
- **R70. NumberInput in a Field.**
  - The input is the control part. It takes the control id, `aria-describedby`, `aria-errormessage`, `required`, `disabled` and `readOnly`.
  - Ark's number input skips the Field's `aria-describedby` (`inputs-ds.md` §9.2). That is a clear bug, not copied, and named.
  - `invalid = error ?? field?.invalid` (DS's).
- **R71. Analytics and test ids stay DS's (wrapper level).**
  - The root `div` takes the rest props and `ref`; the input and the triggers take none. This is the DS precedent in `NumberInput.test.tsx:8-11`, recorded in `lab/NumberInput/ANALYTICS_GAPS.md` as a copy of the DS note.
  - No `--input` or `--increment-trigger` test ids, as DS.
- **R72. `checkPattern` gets `spinbutton`** (APG):
  - `role=spinbutton`, and `aria-valuenow` / `aria-valuemin` / `aria-valuemax` consistent;
  - ArrowUp/Down change `aria-valuenow`, and Home/End reach the bounds;
  - the steppers are not Tab stops.

  It lives in `testing/patternControls.ts`.
- **R73. `fileInput` is UI SDK's mechanics with Zag's results.**
  - **Kernel rejection reasons:** UI SDK's (`'file-type' | 'file-too-large' | 'file-too-small' | 'too-many-files'`), plus `'file-exists'`, Zag's duplicate (`name + size + type`). The lab maps them to DS codes (`FILE_INVALID_TYPE`, `FILE_TOO_LARGE`, `FILE_TOO_SMALL`, `TOO_MANY_FILES`, `FILE_EXISTS`) in one table; custom `validate` strings pass through.
  - **Single mode** (`maxFiles` 1): a new pick replaces.
  - **The hidden input** holds the files through `DataTransfer`, and is cleared on click so the same file can be picked again.
  - **The dropzone:** click, Enter and Space open the picker, but not from an interactive descendant. It shows `data-dragging`.
  - **Not ported** (not in the oracle): UI SDK's item roving and Backspace remove, paste, folder reading, drag-accept / drag-reject status and change announcements. The DS turns Zag's `preventDocumentDrop` off and keeps its own guard; the lab does the same.
- **R74. `checkFile` on the kernel rules.** The lab `checkFile` is the DS `lib/checkFile.ts` with `isValidFileType` (Zag) replaced by `files.ts` `acceptsFile`.
  - Every `checkFile` case of `components/FileUpload/lib/lib.test.ts` must pass: a case-insensitive extension, exact and wildcard MIME, the MIME guessed from the extension when `file.type` is empty, `application/x-moz-file`, an empty accept.
  - Where UI SDK's `acceptsType` differs, `files.ts` follows Zag and a test names the case.
  - The Ark-free DS `lib/{accept,formatFileSize,formatRejection,setInputFiles}` and `useFilePreviewUrl` are imported, not copied.
- **R75. Lab `OverflowTooltip`** (`OverflowTooltip`, `OverflowTooltipTrigger`, `OverflowTooltipContent`). It is the DS parts redrawn on the lab Tooltip with the same API. It opens only while its trigger overflows. `FileUploadItem` needs it.
- **R76. The content level is a node kind.**
  - `PathNode.content?: true` marks a node that has no children and opens a content level.
  - The lab `SelectLevels` gains `renderContent?: (node: PathNode) => ReactNode`, a module-level function in stories. It is drawn inside a `SelectContentLevel`.
  - The kernel's `content-level` slot gets:
    - `role=dialog`;
    - `aria-labelledby` = the trigger item's id;
    - `tabIndex=-1`;
    - `data-slot` from the lab.
- **R77. Value with a custom element. Single select only.**
  - The kernel keeps the path to the content node in `value` (`[...keys, contentKey]`) and the opaque custom value in `SelectState.custom: unknown`. It is controlled through `custom` / `defaultCustom` options and reported in `onValueChange` details as `details.custom`.
  - The lab maps it (kernel spec §6.5):
    - `valueMode='path'`: `[...keys, contentKey, custom]`;
    - `'leaf'`: `custom`.
  - A custom value is any non-string.
  - The value text uses a lab prop `formatCustom?: (custom: unknown) => string`, falling back to the content node's label.
  - The hidden select submits the content key only, which is named.
  - `multiple` with a content node gives a dev warning, and the node renders as a disabled row.
- **R78. Commit by submit.** This answers kernel spec §10.2: the commit is explicit.
  - `SelectContentLevel` renders a `<form>` inside the portalled popup, so it is never nested in a page form.
  - Submit, by Enter in an input or by a submit button, calls `preventDefault` and then `api.commitContent(contentKey, toValue(new FormData(form)))`. The lab prop is `toValue: (data: FormData) => unknown`, module-level in stories.
  - That sets the value and `custom` with reason `'content-commit'`, closes the chain and focuses the trigger.
  - With a `SelectApply` registered, it writes the draft and stays open (R5).
- **R79. Keys, hover and Tab** (kernel spec §6.5):
  - **Opening.** ArrowRight, Enter or Space on the content node's row opens the level and moves DOM focus to its first focusable (`[autofocus]` first).
  - **Inside**, the select keymap ignores every key whose target is in the content level, except Escape. Escape closes the level, focuses the listbox content with the row highlighted, and a second Escape closes the select.
  - **Hover** opens it like a branch. Hover-out keeps it open while focus is inside or a pointer is pressed inside.
  - **Tab** is native inside it. Tab out of it follows the existing Tab model (R37).
  - There is no oracle; FilterCascade has no content level (`cascade-rest.md` (b)).
- **R80. A dialog inside the listbox.**
  - Step 5 built the nested select as `combobox` plus a `role=listbox` content holding `role=group` levels. Kernel spec §6.5 assumed a `menu`. So the content level is a `role=dialog` inside a `listbox`.
  - `checkPattern combobox` gets the named exemption `'content level'` for that ownership, and `API.md` says it.
  - `checkCascade` runs the dialog checks on a `[role=dialog]` level: it is named, focus moves in on open, and Escape returns focus.
- **R81. Popups inside the content level.** Levels are not layers (R4). A lab popover opened inside the content is a child of the select's layer (`LayerParentContext`), so a press inside it does not close the select. One test pins it.

## Global Constraints

The 6b plan's Global Constraints apply unchanged: commits, `$SP`, the ported file header and notices, parity, stories, no hand memo and gates. Also:
- **Parity oracles:** DS `NumberInput` (Zag), DS `FileUpload` (Zag plus DS code), DS `Field` `Basic` / `NumberInputs`. The content level has none; kernel spec §6.5 is its source.
- **New named bugs:** R70 (no describedby), plus any Task 1 finds.
- **Not built:** a scrub area, UI SDK's file-list roving, paste, folders and announcements (R73); a multiple-select content level (R77); `@internationalized/number`; DateInput and friends (spec non-goal).

## Review Focus

1. **Hold to repeat stops.** It stops on pointerup, on pointerleave, at a bound (the trigger goes disabled), and on unmount; no timer survives. Pinned in Task 3 (`hold repeats after 300 ms every 50 ms and stops at the bound`; `unmount clears the hold timer`).
2. **The caret survives a reformat.**
   - Typing `1000` in a currency field and blurring gives `$1,000.00`.
   - Typing a digit in the middle of `$1,000.00` keeps the caret after that digit.
   - Pinned in Task 3 (`the caret stays put across a reformat`, positions from N7).
3. **A file picked twice.** In single mode, the same file again fires nothing, and an edited copy (newer `lastModified`) replaces. Pinned in Task 7 (the `values` ports).
4. **The upload lock.** While a row is loading, the dropzone, the trigger and the Field label click do not open the picker, and Delete stays enabled. Pinned in Task 7 (the `integration` ports).
5. **Content level keys.**
   - ArrowLeft and Home inside an Input move the caret and do not close the level or move the highlight.
   - Escape closes only the level; a second Escape closes the select.
   - Pinned in Task 8 (`keys inside the content level stay with the content`).

---

### Task 1: Measure DS NumberInput and FileUpload

**Files:** create `docs/superpowers/specs/2026-11-27-behaviors-lab-step6c-measurements.md` and `$SP/input-probe-6c.cjs` (not committed).

- [ ] **Step 1:** check that `curl -sf http://localhost:6007/iframe.html` answers. If it does not, report NEEDS_CONTEXT.
- [ ] **Step 2:** probe headless with the repo's `playwright`:
  - `inputs-numberinput--*` (5);
  - `inputs-fileupload--*` (13);
  - `inputs-field--basic` and `--number-inputs`.
- [ ] **Step 3:** record one row per item, with its value and source (probe, or Zag `number-input.machine.mjs` / `connect.mjs` / `file-upload.*` file:line).
  - **NumberInput (N):**
    - N1: every key on the input (arrows ± Shift/Ctrl/Meta/Alt, PageUp/PageDown, Home/End with and without a modifier, Enter), with the value after each;
    - N2: hold timing on the steppers (first repeat, interval), and that the trigger goes disabled at a bound;
    - N3: the wheel with and without `allowMouseWheel`, focused and not;
    - N4: blur clamp, and `allowOverflow`;
    - N5: `beforeinput` refusals (letters, a second `.`, `-` when `min ≥ 0`);
    - N6: the root and input attributes (`inputs-ds.md` §5 list), stepper `aria-label` / `tabIndex` / `aria-controls`;
    - N7: caret positions after a reformat (type into the middle of `$1,000.00` in `NumberInputs`);
    - N8: currency and percent display, what typed text parses to, and percent `step`;
    - N9: focus after a stepper click (`focusInputOnChange`);
    - N10: form reset;
    - N11: `onValueChange` / `onValueCommit` order (a scratch story);
    - N12: `data-focus` / `data-invalid` / `data-disabled` on the root;
    - N13: an empty value: `aria-valuenow`, `aria-valuetext`;
    - N14: inside a Field: the input `id`, `aria-describedby` (absent, R70), and a label click.
  - **FileUpload (U):**
    - U1: each part's attributes in `Basic`, `ButtonTrigger`, `InField`, `Disabled` and `ReadOnly`;
    - U2: a pick (`setInputFiles`), then the rows, the hidden input `files` and `onValueChange`;
    - U3: drop and drag-over (`data-dragging`), a drop on a row, a page drop guard;
    - U4: rejection rows and messages (`Validation`), the dropzone `aria-describedby` and `data-invalid`;
    - U5: Replace and Delete in single and multiple mode, and focus after Delete;
    - U6: the `Uploading` lock;
    - U7: tooltips (`LongFileName`, the row actions) and their open delay;
    - U8: `FormSubmission` FormData.
  - **Field (F10):** `Basic` and `NumberInputs` DOM, as 6b's F rows.
- [ ] **Step 4:** commit `docs(behaviors): record DS NumberInput and FileUpload measurements` (`git add -f`).

### Task 2: Number text, steps and the spinbutton pattern

**Files:**
- Create `packages/behaviors/src/text/number.ts` and `number.test.ts`, ported from `foundation/number/format.ts` and `parse.ts` (with their CT tests).
- Modify `primitives/slider/sliderValues.ts` (export `decimalsOf` and `roundTo`).
- Modify `testing/{patternControls.ts,checkPattern.ts,checkPattern.test.ts}`.
- Modify `src/index.ts` and `THIRD_PARTY_NOTICES.md`.

**Interfaces:**
- Produces:
  ```ts
  export function numberFormatter(locale: string, options?: Intl.NumberFormatOptions): Intl.NumberFormat;
  export function formatNumber(value: number, locale: string, options?: Intl.NumberFormatOptions): string;
  /** NaN when the text is not a number in this locale and format. */
  export function parseNumber(text: string, locale: string, options?: Intl.NumberFormatOptions): number;
  /** Text that can still become a number while typing (`-`, `1.`, `$1,0`). */
  export function isPartialNumber(text: string, locale: string, options?: Intl.NumberFormatOptions, allowNegative?: boolean): boolean;
  ```
- `Pattern` gains `'spinbutton'` (R72).
- [ ] **Step 1:** tests:
  - UI SDK's format/parse cases;
  - `parses the DS story texts as Zag does` (N8 rows);
  - `isPartialNumber accepts a lone minus only when negatives are allowed`;
  - `checkPattern spinbutton flags a missing aria-valuenow, and steppers in the Tab order`;
  - `a native input type=number passes spinbutton`.
- [ ] **Step 2:** implement, run the behaviors gates, and commit `refactor(behaviors): add Intl number text helpers ported from UI SDK`.

### Task 3: Kernel `numberInput` primitive

**Files:**
- Create `packages/behaviors/src/behaviors/repeat.ts` and `repeat.test.ts` (from `direct-manipulation/repeat.ts`, the pointer hold only).
- Create `packages/behaviors/src/primitives/numberInput/{numberInputPrimitive.ts,NumberInput.tsx,NumberInput.test.tsx}`.
- Modify `react/primitives.ts`, `src/index.ts` and `THIRD_PARTY_NOTICES.md` (from `number-input-api.ts` and `number-input.ts`).

**Interfaces:**
- Produces:
  ```ts
  export function holdToRepeat(el: HTMLElement, step: (event: Event) => boolean,
    options?: { delay?: number; interval?: number }): () => void;  // returns false from step to stop
  export type NumberInputReason = 'input-change' | 'input-commit' | 'step-key' | 'increment-press'
    | 'decrement-press' | 'wheel' | 'reset' | 'imperative';
  export interface NumberInputOptions { value?: string; defaultValue?: string;
    onValueChange?(value: string, details: ChangeDetails<NumberInputReason> & { valueAsNumber: number }): void;
    onValueCommit?(…); onValueInvalid?(…); onFocusChange?(focused: boolean): void;
    min?; max?; step?; largeStep?; smallStep?; allowMouseWheel?; allowOverflow?; clampValueOnBlur?;
    focusInputOnChange?; spinOnPress?; formatOptions?; locale?; translations?: { increment?: string; decrement?: string };
    inputMode?; pattern?; name?; form?; disabled?; readOnly?; required?; invalid?; }
  export interface NumberInputState { value: string; focused: boolean; disabled: boolean; readOnly: boolean;
    required: boolean; invalid: boolean; /* + the formatted-text bookkeeping */ }
  ```
- Slots:
  - `root`: `data-disabled`, `data-focus`, `data-invalid` (N12).
  - `input`: `role=spinbutton`, `type=text`, `inputMode`, `pattern` (dropped with `formatOptions`), `aria-roledescription=numberfield`, `aria-valuemin` / `max` / `now` / `text`, `autoComplete=off`, `autoCorrect=off`, `spellCheck=false`, `disabled`, `readOnly`, `required`, `aria-invalid`. It handles `beforeinput`, `input`, `keydown`, `blur`, `focus`, and a non-passive `wheel` bound in `bind`.
  - `increment-trigger` / `decrement-trigger`: `type=button`, `tabIndex=-1`, `aria-label` (`'increment value'` / `'decrease value'`), `aria-controls`, and `disabled` + `data-disabled` at a bound.
    - `pointerdown` keeps focus in the input (a mouse press calls `preventDefault`) and runs `holdToRepeat` with `{ delay: 300, interval: 50 }`.
    - A click with `detail === 0` steps once (keyboard or assistive tech).
- Form reset restores the initial value; `fieldset disabled` is tracked as in the select primitive.
- [ ] **Step 1:** tests:
  - every N1 key, with its value;
  - `hold repeats after 300 ms every 50 ms and stops at the bound` (fake timers) (Review Focus 1);
  - `unmount clears the hold timer`;
  - `beforeinput refuses what cannot become a number` (N5);
  - `blur clamps unless allowOverflow` (N4), plus `onValueInvalid` on overflow;
  - `the wheel steps only while focused and allowed` (N3);
  - `the caret stays put across a reformat` (N7) (Review Focus 2);
  - `Enter commits the formatted text; unparsable text reverts`;
  - `an empty value drops aria-valuenow` (N13);
  - `form reset restores the first value`;
  - `checkPattern spinbutton gives 0 problems`.
- [ ] **Step 2:** implement, run the behaviors gates, and commit `refactor(behaviors): add a number input primitive ported from UI SDK`.

### Task 4: Lab NumberInput

**Files:** create `lab/NumberInput/{NumberInput.tsx,index.ts,NumberInput.test.tsx,API.md,ANALYTICS_GAPS.md}`.

**Interfaces:**
- R67 props. The markup follows `components/NumberInput/NumberInput.tsx:41-60`: root `div`, `input`, a control `div`, and two trigger `button`s with `ChevronUp` / `ChevronDown`. Classes come from `components/NumberInput/classes`, which is Ark-free; check it with `arkReach`.
- Field wiring follows R70, through `useFieldControl` on the input.
- [ ] **Step 1:** tests.
  - Port every `components/NumberInput/NumberInput.test.tsx` scenario, including the wrapper-level analytics and the click resolution through `captureAnalyticsClicks`.
  - The DS test leaves `{ArrowUp}` unasserted in jsdom; the lab asserts the value, `'1'`.
  - Plus:
    - `a NumberInput in a Field is labelled, described and invalid` (R70);
    - `clicking the FieldLabel focuses the input`;
    - `controlled value with formatOptions shows the formatted text`;
    - `lookParity` against DS for `Basic`, `Disabled`, `WithValue` and `WithError`, and for a currency-formatted value;
    - `checkPattern spinbutton`.
- [ ] **Step 2:** implement, run the DS gates, and commit `refactor(design-system): add the lab NumberInput on the number input primitive`.

### Task 5: Kernel file rules and the `fileInput` primitive

**Files:**
- Create `packages/behaviors/src/behaviors/files.ts` and `files.test.ts` (from `foundation/forms/files.ts`, minus folder paths).
- Create `packages/behaviors/src/primitives/fileInput/{fileInputPrimitive.ts,FileInput.tsx,FileInput.test.tsx}` (from `file-input-api.ts`, `file-input.ts` and `file-input-dropzone.ts`).
- Modify `react/primitives.ts`, `src/index.ts` and `THIRD_PARTY_NOTICES.md`.

**Interfaces:**
- Produces:
  ```ts
  export type FileRejectionReason = 'file-type' | 'file-too-large' | 'file-too-small' | 'too-many-files' | 'file-exists' | (string & {});
  export interface FileRules { accept?: string | string[]; maxFiles?: number; maxSize?: number; minSize?: number;
    validate?: (file: File) => string[] | null }
  export function acceptsFile(file: { name: string; type: string }, accept: string | string[] | undefined): boolean;
  export function validateFiles(incoming: File[], held: File[], rules: FileRules):
    { accepted: File[]; rejected: { file: File; reasons: FileRejectionReason[] }[] };
  export type FileInputReason = 'picker' | 'drop' | 'remove' | 'reset' | 'imperative';
  export interface FileInputOptions extends FileRules { value?: File[]; defaultValue?: File[];
    onValueChange?(files: File[], details: ChangeDetails<FileInputReason>): void;
    onReject?(rejections: { file: File; reasons: FileRejectionReason[] }[]): void;
    disabled?; readOnly?; required?; invalid?; name?; allowDrop?: boolean }
  export interface FileInputState { files: File[]; rejected: …; dragging: boolean; disabled; readOnly; required; invalid }
  // api: open(), remove(file), setFiles(files, reason), clearRejected()
  ```
- Slots:
  - `root`: `data-dragging`, `data-disabled`, `data-readonly`.
  - `input` (hidden): `type=file`, `tabIndex=-1`, `aria-hidden`, the visually hidden style, `accept`, `multiple` when `maxFiles > 1`, `required`, `disabled` and `name`. It is written through `DataTransfer` and cleared on click.
  - `trigger`: `type=button`; a press calls `open()`.
  - `dropzone`: `role=button`, `tabIndex` 0 unless disabled; click, Enter and Space open the picker (not from an interactive descendant); dragover, dragleave and drop; `aria-disabled`, `data-disabled`, `data-invalid`, `data-dragging`.
- The rest follows R73.
- [ ] **Step 1:** tests:
  - UI SDK's files cases, plus the R74 Zag cases (a MIME guessed from the extension, `x-moz-file`);
  - `single mode replaces; all-rejected keeps the held file`;
  - `duplicates are file-exists`;
  - `too-many-files past maxFiles`;
  - `the dropzone opens the picker on click, Enter and Space, but not from a button inside`;
  - `drop lists the dropped files and sets dragging while over`;
  - `the hidden input holds the files and re-picking the same file fires`;
  - `disabled and read-only are inert`.
- [ ] **Step 2:** implement, run the behaviors gates, and commit `refactor(behaviors): add file rules and a file input primitive ported from UI SDK`.

### Task 6: Lab OverflowTooltip and FileUpload parts

**Files:**
- Create `lab/OverflowTooltip/{OverflowTooltip.tsx,OverflowTooltipTrigger.tsx,OverflowTooltipContent.tsx,index.ts,OverflowTooltip.test.tsx}` (R75).
- Create `lab/FileUpload/`: one file per DS part (9) plus `FileUploadContext.tsx`, `FileUploadItemContext.tsx`, `lib/checkFile.ts` (R74), `index.ts` and `API.md`.
  - The DS logic of `FileUpload.tsx:105-279` is ported onto the kernel api, with the same comments.
  - Copy `ANALYTICS_GAPS.md` as is.
- Port the tests: `FileUpload.test.tsx`, `FileUploadPickers.test.tsx`, `lib/lib.test.ts` (the `checkFile` and accept cases on the lab copy) and `useFilePreviewUrl.test.ts` (DS hook, imported).

**Interfaces:**
- Every DS export of `components/FileUpload/index.ts`, with the same props, `data-slot`s and test-id slots (`inputs-ds.md` §6 table).
- Rejections use the DS types (`types.ts`, imported) through the R73 map.
- Field wiring:
  - `disabled`, `readOnly` and `required` are `own ?? field`; `invalid` is `error || field?.invalid` (DS's).
  - The hidden input takes the control id and describedby, so a `FieldLabel` click opens the picker. DS cancels the click while it is blocked.
  - The dropzone's `aria-labelledby` is `[field label id, text id]`.
- [ ] **Step 1:** port those test files' scenarios one to one. Then:
  - `OverflowTooltip opens only when its trigger overflows`;
  - `lookParity` against DS for `Basic`, `ButtonTrigger`, `Multiple` and `Disabled`;
  - `noArk` stays green.
- [ ] **Step 2:** implement, run the DS gates, and commit `refactor(design-system): add the lab FileUpload on the file input primitive`.

### Task 7: FileUpload, the remaining DS tests

**Files:** `lab/FileUpload/*.test.tsx`, plus fixes in `lab/FileUpload/*` the ports reveal.

- [ ] **Step 1:** port, scenario for scenario (`inputs-ds.md` §6 lists each one):
  - `FileUploadError.test.tsx`;
  - `FileUploadItem.test.tsx` (rows, actions, tooltips on the lab OverflowTooltip and Tooltip);
  - `FileUpload.integration.test.tsx` (Review Focus 4);
  - `FileUpload.values.test.tsx` (Review Focus 3);
  - `FileUpload.a11y.test.tsx`;
  - `FileUpload.analytics.test.tsx`;
  - `FileUpload.testid.test.tsx`.

  Use the DS `FileUpload.test.helpers.tsx`, imported if it reaches no Ark, else a lab copy.
- [ ] **Step 2:** make them pass, run the DS gates, and commit `test(design-system): port the DS FileUpload tests to the lab FileUpload`.

### Task 8: Kernel content level

**Files:** `packages/behaviors/src/primitives/select/{selectPrimitive.ts,selectLevels.ts,Select.tsx,Select.test.tsx}`, `text/pathSearch.ts` (the `content` field), and `testing/{patternPopups.ts,checkPattern.test.ts}`.

**Interfaces:**
- Produces:
  - `PathNode.content?: true` (R76).
  - `SelectOptions`:
    - `custom?: unknown`;
    - `defaultCustom?: unknown`;
    - `onValueChange` details gain `custom?: unknown` (R77);
    - `SelectReason` gains `'content-commit'`.
  - `SelectState.custom: unknown`.
  - `SelectInternals.commitContent(key: string, custom: unknown): void`.
  - Levels yield `{ parent, kind: 'items' | 'content', items, status }`.
  - Slot `content-level`: `props { parent: string }`, `role=dialog`, `aria-labelledby` = `id('item', parent)`, `tabIndex=-1`. `bind` moves focus in on a keyboard open, and keeps the level open on hover-out while it holds focus or a pointer press (R79).
- Behavior:
  - The `keydown` on the content returns early for targets inside a `content-level`, except Escape.
  - Escape closes only the level and focuses the content.
  - `tab()` lets Tab through inside it.
  - `pathSearch` and `closedKey` skip content nodes (no path to type into).
  - `multiple` warns (R77).
- [ ] **Step 1:** tests:
  - `ArrowRight, Enter and Space on a content row open its level and focus its first field`;
  - `keys inside the content level stay with the content` (Review Focus 5: ArrowLeft, Home, letters and Tab);
  - `Escape closes the level and highlights its row; a second Escape closes`;
  - `hover-out keeps the level while it holds focus`;
  - `commitContent sets the path and the custom value, reports content-commit, closes and focuses the trigger`;
  - `with Apply, commitContent writes the draft and stays open`;
  - `a controlled custom value shows on reopen`;
  - `a popover inside the content level does not close the select on a press inside it` (R81);
  - `checkPattern combobox with an open content level gives 0 problems beyond the content-level exemption` (R80);
  - `checkCascade runs the dialog checks on the content level`.
- [ ] **Step 2:** implement. Keep every select test green, run the behaviors gates, and commit `refactor(behaviors): add content levels to the select primitive`.

### Task 9: Lab content level

**Files:** `lab/Select/{collection.ts,Select.tsx,SelectLevels.tsx,SelectContentLevel.tsx (new),index.ts,Select.test.tsx}`.

**Interfaces:**
- `createListCollection` takes `isContent?: (item: T) => boolean`, which sets `content: true`.
- `SelectLevels` gains `renderContent?: (node: PathNode) => ReactNode` (R76).
- `SelectContentLevel`: `Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit'> & TestableProps & { toValue: (data: FormData) => unknown }`. It renders the kernel `content-level` slot as a `form` (R78), with `data-slot='select-content-level'`, test id `--content-level`, and the `LEVEL_PANEL` recipe plus `p-8 gap-8`.
- Lab `Select`:
  - `formatCustom?: (custom: unknown) => string`;
  - `value` / `defaultValue` / `onValueChange` widen by R77: path mode `Array<string | object>`, leaf `string | object | null`.
- [ ] **Step 1:** tests:
  - `a custom range commits from two Inputs by Enter and by Apply` (`['period','custom',{ from: '1', to: '7' }]` in path mode, the object in leaf mode);
  - `the trigger shows formatCustom's text`;
  - `the hidden select submits the content key` (R77);
  - `the content level's Inputs are not wired to an enclosing Field` (they sit under `FieldControlScope value={null}`, as R64);
  - `checkPattern` per R80.
- [ ] **Step 2:** implement, run the DS gates, and commit `refactor(design-system): add content levels to the lab Select`.

### Task 10: Stories and the parity probe

**Files:**
- Create `lab/NumberInput/NumberInput.stories.tsx`, `lab/FileUpload/FileUpload.stories.tsx`, `lab/primitives/{NumberInput,FileInput}.stories.tsx`.
- Modify `lab/Field/Field.stories.tsx` (add `Basic` and `NumberInputs`) and `lab/Select/Select.stories.tsx` (add `CustomRange`).
- Use `$SP/input-parity-6c.cjs` (not committed).

- [ ] **Step 1:** stories, lab above and DS below:
  - NumberInput: all 5;
  - FileUpload: all 13, with DS `args`;
  - Field: `Basic` and `NumberInputs`.
  - **`CustomRange`** (lab only, no oracle):
    - a period Select with `Week`, `Month` and a `Custom range` content node;
    - module-level `renderPeriodContent` (two lab `Input`s named `from` and `to`, plus a DS `Button type=submit` reading `Apply`), `toRange` and `formatRange`;
    - `valueMode='path'`.

  Every story starts closed. Use no wrappers, and give the overviews the R67–R81 differences and bugs.
- [ ] **Step 2:** probe:
  - NumberInput against DS: N1–N14 (keys, hold, wheel, blur, caret, formats, focus);
  - FileUpload against DS: U1–U8 (picks through `setInputFiles`, drops through a synthetic `DataTransfer`);
  - Field `Basic` / `NumberInputs` DOM (F10);
  - `CustomRange` against R79 (keys, hover, Escape, commit).

  Report a ✓/✗ table. Fix every ✗ that is not a named ruling.
- [ ] **Step 3:** run all gates and commit `docs(design-system): show the lab NumberInput, FileUpload and a content level beside DS`.

### Task 11: Docs

**Files:**
- `lab/NumberInput/API.md`, `lab/FileUpload/API.md`, `lab/OverflowTooltip/API.md`;
- `lab/Select/API.md` (the content level);
- `lab/Field/API.md` (the NumberInput and FileUpload rows);
- `lab/README.md`;
- `packages/behaviors/THIRD_PARTY_NOTICES.md` (check the lines from Tasks 2, 3 and 5).

- [ ] **Step 1:** each `API.md` gets:
  - props and parts;
  - the behavior model (R68, R73, R76–R79);
  - ARIA (R72, R80);
  - "DS / Ark / Zag bugs not copied" (R70 and Task 1's);
  - a migration table from the DS import (NumberInput callbacks change shape, R67; FileUpload props unchanged).
- [ ] **Step 2:** `README.md`:
  - widget rows for NumberInput (`numberInput`, `spinbutton`), FileUpload (`fileInput`, none) and OverflowTooltip (`tooltip`);
  - the probe counts;
  - the Deferred line drops content levels and the lab Field;
  - "Hand-written" rows for the DS FileUpload logic ported as lab code (target: a `fileInput` option each), the NumberInput classes import, and the `checkFile` copy.
- [ ] **Step 3:** run the gates and `pnpm exec biome check`, then commit `docs(design-system): document the lab NumberInput, FileUpload and content levels`.
