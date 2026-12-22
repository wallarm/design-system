# Behaviors Lab step 6c: DS NumberInput, FileUpload and Field measurements

Measured in headless Chromium (Playwright 1.63, macOS, viewport 1400×900) against Storybook :6007.
Ark `@ark-ui/react` 5.39.2, Zag 1.43.3, as in steps 5 and 6b.

Stories: `inputs-numberinput--{basic,sizes,disabled,with-value,with-error}`,
`inputs-fileupload--{basic,button-trigger,in-field,multiple,single-file-chosen,with-description,uploading,validation,disabled,read-only,stored-file,long-file-name,form-submission}`,
`inputs-field--{basic,number-inputs}`.

Storybook drops URL `args` for these stories (no control argTypes), so rows that need props the DS
stories do not set come from a scratch story file (`Zz Probe 6c`, deleted after the run, never
committed). It has three stories:

- `Callbacks`: DS NumberInputs with logged callbacks in a `<form>` with a reset button: `min=0 max=10 defaultValue='5'`, an empty one, `focusInputOnChange={false}`, `allowMouseWheel`, `allowOverflow`, percent and currency; plus an `invalid` Field with a `required readOnly` NumberInput, a description and a `FieldError`, and a valid Field with `min=0 max=10`.
- `Config`: one DS NumberInput whose props come from a `cfg` JSON query parameter (`defaultValue: '0'` as DS, plus the row's props), with logged callbacks.
- `Files`: a DS FileUpload with `maxFiles={3}`, logged `onValueChange` / `onFileReject`, Dropzone, Error and rows.

Sources:

- **NM**: `node_modules/.pnpm/@zag-js+number-input@1.43.3/node_modules/@zag-js/number-input/dist/number-input.machine.mjs`
- **NC**: the same dir, `number-input.connect.mjs`; **NU** `number-input.utils.mjs`; **NT** `number-input.translations.mjs`; **NK** `cursor.mjs`
- **EV**: `@zag-js+dom-query@1.43.3/…/dist/event.mjs`; **FM** the same dir, `form.mjs`
- **ANI**: `@ark-ui/react/dist/components/number-input/number-input-input.js`; **UNI** `…/use-number-input.js`
- **FC**: `@zag-js+file-upload@1.43.3/…/dist/file-upload.connect.mjs`; **FMa** `file-upload.machine.mjs`; **FU** `file-upload.utils.mjs`
- **DT**: `@zag-js+file-utils@1.43.3/…/dist/data-transfer.mjs`
- **DS**: `packages/design-system/src/components/`

"Probe" means a Playwright run of `$SP/input-probe-6c.cjs` (sections N1…N14, F10, U1…U8) or the
one-off `$SP/t6c.cjs` (the N7/N8 rows on `inputs-field--number-inputs`), not committed. Logs:
`$SP/probe6c-*.log`. Attribute sets are the element's attributes as JSON; `class` and `style`
are dropped unless the row is about them. Ids like `_r_0_` are React `useId` values.

## Rulings checked against these numbers

The plan says a measured value wins over a planning default. Three rulings change: R68 (keymap), R70 (describedby) and R75 (a DS bug to avoid).

| Ruling | Measured | Result |
|---|---|---|
| R67 API | DS `defaultValue` `'0'` (input value `0`, `aria-valuenow="0"`); callbacks fire as N11 lists | holds |
| R68 keymap | Shift = `largeStep` (5 → 15). **Ctrl and Meta step by `step`** (5 → 6), and **Alt steps by `smallStep`** (5 → 5.1). PageUp/PageDown do nothing. Home/End go to the bounds; Ctrl, Meta or Alt skips them, Shift does not (N1) | **changed**: Alt, not Ctrl/Meta, gives `smallStep` (EV:96-104). Page keys: none |
| R68 hold | First step on pointerdown; the first repeat ~365 ms after the press (300 ms delay, then the first 50 ms tick); then every ~50 ms. Stops on pointerup, on pointerleave, and at a bound (N2) | holds |
| R68 value | Empty text: no `aria-valuenow`; `valueAsNumber` NaN (N13) | holds |
| R68 overflow | Blur clamps; Enter only formats, it does not clamp; `allowOverflow` leaves 15 and keeps the trigger enabled (N4) | holds; Enter not clamping is Zag's (NM:186-188) |
| R68 caret | Positions in N7 | holds |
| R69 parse | `$1,000.50` → 1000.5; `1000` → `$1,000.00`; `-3` → `-$3.00`; `e` is refused, so `1e3` types as `13`; percent refuses `.`, so `12.5%` types as `125%` = 1.25 (N8) | holds. There is no `1e3` case to match: the `e` never gets in |
| R70 Field | The DS NumberInput in a Field **has** `aria-describedby` = the helper text id (Ark adds it, ANI:14). It has **no** `aria-errormessage` while the Field is invalid and its `FieldError` is mounted (N14) | **changed**: no describedby bug. The missing `aria-errormessage` is the named Ark bug |
| R70 invalid | `invalid = error ?? field?.invalid`. In a valid Field `invalid` is `false`, so out of range shows no `data-invalid`. Outside a Field `invalid` is `undefined`, and Zag shows out of range as `data-invalid` while the input is focused (N4, N12, N14) | holds, with the out-of-range case pinned |
| R71 analytics | The root takes the rest props and `data-testid`; the input and the triggers take no consumer prop (N6) | holds |
| R72 spinbutton | `role=spinbutton`, `aria-valuemin`/`max`/`now`; the steppers are `tabindex=-1`; Tab from the input skips them (N6) | holds |
| R73 file input | Single mode replaces (U2). The hidden input is written through `DataTransfer` on accept and cleared on click (FU:52-60, FC:205-207). Enter and Space on the dropzone open the picker (U1). `data-dragging` on dragover (U3) | holds |
| R73 duplicate | Multiple mode: `FILE_EXISTS`, message `a.txt — Already added`. Single mode drops it silently (U2, U4) | holds |
| R75 OverflowTooltip | The first hover on a truncated name never opens it. The trigger starts measuring on `pointerenter`, while the tooltip is still disabled. A second pointer move opens it after ~385 ms (U7) | **measured: DS bug**. See U7 |

## NumberInput (N)

| Row | Value | Source |
|---|---|---|
| N1 keys (from 5, no bounds) | ArrowUp 6, ArrowDown 4; Shift+ArrowUp 15, Shift+ArrowDown −5; Ctrl+ArrowUp 6, Ctrl+ArrowDown 4; Meta+ArrowUp 6, Meta+ArrowDown 4; **Alt+ArrowUp 5.1, Alt+ArrowDown 4.9**; PageUp 5, PageDown 5 (no change); Home −9007199254740991, End 9007199254740991 (`MIN/MAX_SAFE_INTEGER`); Shift+Home −9007199254740991; Ctrl+Home 5, Meta+End 5, Alt+End 5 (skipped) | probe; NC:157-193 (`keyMap`), EV:96-104 (`getEventStepValue`: Alt + arrow → `smallStep`; Shift + arrow or a page key → `largeStep`); EV:63 (`isModifierKey` = ctrl, alt or meta) |
| N1 Enter | `05.50` + Enter → `5.5` (format, no clamp) | probe; NM:186-188 |
| N1 bounds `min=0 max=10` | 9 + Shift+ArrowUp → 10; Home → 0; End → 10; empty + ArrowUp → 1; empty + ArrowDown → 0 (−1 clamped) | probe; NM:345-354 |
| N1 float step | `step=0.1`: 0.2 + ArrowUp → `0.3` (no float noise) | probe |
| N1 readOnly | ArrowUp does nothing; both triggers `disabled` + `data-disabled` | probe; NC:472-473, 604 |
| N2 hold timing | Samples [ms after pointerdown, value]: [21, 1], [368, 2], [422, 3], [471, 4], [521, 5], [568, 6], [622, 7], [663, 8], [718, 9]. A 700 ms hold from 0 gives 9 | probe; NM:261-272 (300 ms timeout, 50 ms interval) |
| N2 single click | One click = one step (0 → 1); two decrement clicks → −1 | probe |
| N2 pointerleave | Moving off the trigger at 450 ms stops the spin: 4, still 4 300 ms later | probe; NC:666-669, 697-699 |
| N2 at a bound | `max=3`, hold increment: stops at 3; the increment trigger gets `disabled=""` `data-disabled=""`, the decrement trigger stays enabled. The spin ends through `observeAttributes(disabled)` | probe; NM:291-300 |
| N2 focus | After a hold the input has focus | probe |
| N3 wheel | No `allowMouseWheel`: the wheel changes nothing and is not `preventDefault`ed. `allowMouseWheel`, input not focused: nothing. `allowMouseWheel`, focused: wheel up → 1, then two wheel-downs → −1 (one step per event), `defaultPrevented: true`. Shift+wheel up: +1 (no large step) | probe; NM:301-314 |
| N4 blur clamp (`min=0 max=10`) | Typed `15` → `10`; `-3` → `0`; empty stays empty; `7.` → `7`; `abc` types nothing (refused) and stays empty | probe; NM:170-185 |
| N4 out of range while typing | Typing `15`, focused: root `data-invalid`, input `aria-invalid="true"` (outside a Field, `invalid` undefined, Zag computes it). Enter on `15` keeps `15` | probe; NC:471 |
| N4 `allowOverflow` | Typed `15` then blur stays `15`, root `data-invalid`, input `aria-invalid="true"`. 10 + ArrowUp → 11; the increment trigger stays enabled | probe; NM:35, 82-83, 347 |
| N4 `clampValueOnBlur={false}` | Typed `15` then blur stays `15` | probe |
| N5 refusals (`beforeinput`) | Refused: a letter (`a`), `e`, a second `.` (`1.5` + `.` stays `1.5`), `+`, `-` after a digit (`5` + `-`), `-` with the caret in the middle (`1|2`), and a whole-string `1e3` insert. Accepted: `-` and `.` and `-.` into an empty field, `,` (`1,`), a space (`1 `) | probe; NC:591-601 (`isValidPartialNumber` of the would-be text) |
| N5 `-` with `min ≥ 0` | Accepted with `min=0` and `min=1`: Zag builds the parser without `minValue` | probe; NU:848-850 |
| N5 multi-char insert | `execCommand('insertText', '12abc')` into empty: **accepted** (`12abc`). A Playwright `fill('1e3')` over `12.5`: refused (stays `12.5`) | probe |
| N5 pattern | Input `pattern="-?[0-9]*(.[0-9]+)?"` (dropped with `formatOptions`), `inputmode="decimal"`; `validity.patternMismatch` true for `12abc` | probe; NC:563 |
| N6 root | `{"tag":"div","id":"number-input:_r_0_","data-scope":"number-input","data-part":"root","dir":"ltr","data-testid":"number-input"}`; no `data-slot` | probe; NC:502-511 |
| N6 input | `{"tag":"input","data-scope":"number-input","data-part":"input","dir":"ltr","id":"number-input:_r_0_:input","role":"spinbutton","pattern":"-?[0-9]*(.[0-9]+)?","inputmode":"decimal","autocomplete":"off","autocorrect":"off","spellcheck":"false","aria-roledescription":"numberfield","aria-valuemin":"-9007199254740991","aria-valuemax":"9007199254740991","aria-valuenow":"0","type":"text","value":"0"}`; `aria-invalid` absent when not invalid; no `aria-valuetext` (no `translations.valueText`) | probe; NC:554-580 |
| N6 input with props | `name='qty' required min=0 max=10`: adds `name="qty"`, `required=""`, `aria-valuemin="0"`, `aria-valuemax="10"` | probe |
| N6 control | `{"tag":"div","data-scope":"number-input","data-part":"control","dir":"ltr","role":"group","aria-disabled":"false"}`; adds `data-focus=""` while focused | probe; NC:531-543 |
| N6 increment | `{"tag":"button","data-scope":"number-input","data-part":"increment-trigger","dir":"ltr","id":"number-input:_r_0_:inc","aria-label":"increment value","type":"button","tabindex":"-1","aria-controls":"number-input:_r_0_:input"}` | probe; NC:672-683; NT |
| N6 decrement | as increment with `decrement-trigger`, `id` `…:dec`, `aria-label="decrease value"` (not "decrement") | probe; NT |
| N6 icons | `ChevronUp` / `ChevronDown` svg `aria-hidden="true"` `focusable="false"` | probe |
| N6 Tab | Tab from the input goes past both triggers (to `body` in the story) | probe |
| N6 Disabled | Root `data-disabled=""`; input `disabled=""` `data-disabled=""`; both triggers `disabled` `data-disabled` | probe |
| N6 WithError | Root `data-invalid=""`; input `aria-invalid="true"` `data-invalid=""` | probe |
| N6 WithValue | `value='999'` controlled, no handler: input `999`, `aria-valuenow="999"` | probe |
| N6 sizes | Root heights 36 / 32 / 24 (default, medium, small; `h-36` / `h-32` / `h-24`); trigger boxes 16×14 / 14×12 / 12×10 | probe; DS NumberInput/classes.ts |
| N7 caret (currency, `$1,000.00`, scratch `step=0.01`) | Caret 2 (`$1\|,000.00`) type `5` → `$15,000.00` caret 3, Enter keeps 3. Caret 3 type `5` → `$1,5000.00` caret 4 (raw while typing); Enter → `$15,000.00` caret 4. Caret 1 type `9` → `$91,000.00` caret 2. Caret 9 (end) type `1` → `$1,000.001` caret 10; Enter → `$1,000.00` caret 9. Caret 5 type `7` → `$1,0070.00` caret 6; Enter → `$10,070.00` caret 6 | probe; NK (`getNextCursorPosition`: common prefix, then common suffix) |
| N7 Backspace | Caret 3 Backspace removes the `,`: `$1000.00` caret 2; Enter → `$1,000.00` caret 2 | probe |
| N7 ArrowUp keeps the caret | Caret 2, ArrowUp → `$1,000.01` caret 2. Selection 0..3, ArrowUp → `$1,000.02` caret 9 (end) | probe; NM:414-421 (no recorded selection on a non-CHANGE event → the old selection, `restoreCursor` by prefix/suffix) |
| N7 on `NumberInputs` | Price `$99.99`, caret 2 type `1` → `$919.99` caret 3; Enter keeps it. Caret 1 type `1`, Enter → `$1,919.99` caret 2 (the comma added before the caret moves it past) | probe (t6c) |
| N7 typing is not reformatted | Each `input` event keeps the raw text (`$1,5000.00`); only Enter, blur and a step reformat | probe; NM:414-415 |
| N8 initial (`NumberInputs`) | Quantity `1` (`aria-valuenow` 1); price `$99.99` (99.99); discount `10%` (0.1). `pattern` dropped on the two formatted inputs, `inputmode="decimal"` on all three | probe |
| N8 currency typed → value | `12` → `$12.00` (12); `$12` → `$12.00`; `1234.5` → `$1,234.50`; `12.345` → `$12.35` (12.35); `-5` → `-$5.00`; `1,2` → `$12.00` (12); `1000` → `$1,000.00`; `$1,000.50` → `$1,000.50` (1000.5); `1e3` types `13` → `$13.00`; `12.5` → `$12.50` | probe; NU:851-862 |
| N8 currency step | `$99.99` + ArrowUp → `$100.00` (step 0.01) | probe |
| N8 percent step | Default step for percent is 0.01: `10%` + ArrowUp → `11%`; Shift+ArrowUp → `21%` (largeStep 0.1). A percent field without bounds, `defaultValue='0.1'`, renders `0%` (see N8 quirk) | probe; NU:863-869 |
| N8 percent typed → value | `.` is refused. `50` → `50%` (0.5); `50%` → `50%`; `0.5` types `05` → `5%` (0.05); `150` → `150%` (1.5, Enter does not clamp); `33.333` types `33333` → `33,333%` (333.33); `12.5%` types `125%` → `125%` (1.25); `-3` → `-3%` (−0.03); `1e3` types `13` → `13%` | probe; t6c |
| N8 percent blur clamp | After `33,333%`, blur clamps to `max=100` → `10,000%` (`aria-valuenow` 100) | probe |
| N8 plain | `1e3` types `13`; `-3` + Enter → `-3` (no clamp on Enter, `min=1`); `12.5` → `12.5`; quantity `500` + blur → `100` | probe |
| N8 `aria-valuetext` | Absent in every case, the formatted ones too | probe; NM:84-87 |
| N9 focus after a stepper | Clicking increment from an unfocused field focuses the input (`focusInputOnChange` default true). Mouse `pointerdown` on a trigger is `preventDefault`ed. A programmatic `button.click()` does nothing (the behavior is on pointerdown) | probe; NC:684-693, NM:339-344 |
| N9 `focusInputOnChange={false}` | The click steps (0 → 1); focus stays on `body`; the root **still shows `data-focus`** (the machine is in a focus-tagged state with no DOM focus) | probe. Oracle quirk |
| N10 form reset | `defaultValue='5'`, typed 3, blur, form reset → `5`, and `onValueChange` fires `change:5:5`. `FormData.get('qty')` = `5` | probe; FM:66-75, NM:273-283 |
| N11 callbacks (`min=0 max=10`, default 5) | Focus: `onFocusChange(true, '5')`. Type `7` (→ `57`): `change:57`. ArrowUp: `change:10`, then **`onValueInvalid('rangeUnderflow', '10')`**. Enter: `focus:false:10`, `commit:10`. Fill `42`: `change:42`. Blur from `42`: `change:10`, `focus:false:42`, **`commit:42`**, **`invalid:rangeUnderflow:10`**. Decrement click from blurred: `focus:true:10`, `change:9`. Home: `change:0`. Fill `-4` + Enter: `change:-4`, `focus:false:-4`, `commit:-4` (value stays −4). Blur: `change:0`, `focus:false:-4`, `commit:-4`, `invalid:rangeUnderflow:0` | probe; NM:97-103, 170-185, 399-413 |
| N11 controlled, no handler | `value='999'`: ArrowUp leaves `999`; typed `1` shows `9991`; blur puts `999` back | probe |
| N12 root data | Idle: none. Focused: `data-focus` (also on the control). Focused, typed 20 over `max=10`: `data-focus` + `data-invalid`. Blurred (clamped): none | probe; NC:502-511 |
| N13 empty value | `defaultValue=''`: input `value=""`, **no** `aria-valuenow`, no `aria-valuetext`; triggers enabled. Increment from empty → `1`. Cleared + blur stays empty, `aria-valuenow` absent | probe; NC:578 |
| N14 in a Field (`NumberInputs`) | Input `id` = the Field control id (`_r_0_`); label `for="_r_0_"`, `id="field::_r_0_::label"`; input **has** `aria-describedby="field::_r_0_::helper-text"`; no `aria-labelledby` on the input; trigger `aria-controls` = the Field control id; the NumberInput root keeps its own id `number-input:_r_1_`. No duplicate id, no dangling reference | probe; UNI:14-24, ANI:14 |
| N14 invalid Field + FieldError | Root `data-invalid`; input `aria-invalid="true"` `data-invalid=""` `required` `readonly`, `aria-describedby` = helper only, **no `aria-errormessage`** although `field::_r_7_::error-text` is mounted (`role=alert`). Increment trigger `disabled` (readOnly) | probe. Ark bug (R70) |
| N14 valid Field, out of range | `min=0 max=10`, typed 50, focused: **no** `data-invalid`, no `aria-invalid` (DS passes `invalid={false}` from the Field) | probe; DS NumberInput.tsx:46 |
| N14 label click | Focuses the input; caret at the end (`[1,1,"1"]`, `[6,6,"$99.99"]`). After typing 50 in the valid Field, a label click blurs first, so the value clamps to `10`, caret 2 | probe |
| N14 accessible tree | `spinbutton "Quantity": "1"`, `group` (control) with `button "increment value"` and `button "decrease value" [disabled]` (at `min`) | probe |

## FileUpload (U)

| Row | Value | Source |
|---|---|---|
| U1 Basic root | `{"tag":"div","data-scope":"file-upload","data-part":"root","dir":"ltr","id":"file:_r_0_","data-slot":"file-upload","data-testid":"file-upload"}` | probe; FC:85-94 |
| U1 Basic dropzone | `{"tag":"div","data-scope":"file-upload","data-part":"dropzone","dir":"ltr","id":"file:_r_0_:dropzone","tabindex":"0","role":"button","aria-label":"dropzone","aria-labelledby":"_r_2_","data-analytics-id":"FILE_UPLOAD_DROPZONE","data-slot":"file-upload-dropzone","data-testid":"file-upload--dropzone"}`; text `Drag and drop files or click to select` in `<span id="_r_2_">`. Zag's `aria-label="dropzone"` stays but is overridden by `aria-labelledby` (name = the text) | probe; FC:95-110, DS FileUploadDropzone.tsx:44-56 |
| U1 Basic hidden input | `{"tag":"input","id":"file:_r_0_:input","tabindex":"-1","aria-hidden":"true","data-slot":"file-upload-hidden-input","data-testid":"file-upload--hidden-input","type":"file"}`; style `border: 0px; clip: rect(0px, 0px, 0px, 0px); height: 1px; margin: -1px; overflow: hidden; padding: 0px; position: absolute; width: 1px; white-space: nowrap; overflow-wrap: normal;`; `multiple` only when `maxFiles > 1`; `accept` when set | probe; FC:191-210 |
| U1 ButtonTrigger | `{"tag":"button","data-slot":"file-upload-trigger","data-testid":"file-upload--trigger","data-scope":"file-upload","data-part":"trigger","dir":"ltr","id":"file:_r_0_:trigger","type":"button"}`, text `Select file` | probe; FC:172-190 |
| U1 InField | Field label `for="_r_0_"` `data-required`; hidden input `id="_r_0_"` (the Field control id), `required`, `accept=".wasm"`, `aria-describedby="field::_r_0_::helper-text"`. Dropzone `aria-labelledby="field::_r_0_::label _r_3_"`, **no** `aria-describedby`; name `WASM module * Choose a .wasm module or drop it here`. The FileUpload root keeps its own id `file:_r_1_` | probe |
| U1 InField label click | Opens the file chooser (label `for` = the hidden input) | probe |
| U1 Disabled | Root `data-disabled`; dropzone `aria-disabled="true"` `data-disabled`, **no** `tabindex`; hidden input `disabled`; row Replace and Delete `disabled`. A dropzone click opens nothing | probe |
| U1 ReadOnly | Root `data-readonly`; **no dropzone rendered**; hidden input `disabled`; rows keep `FileUploadItemAction` (`Download policy.wasm`), no Replace, no Delete | probe |
| U1 rows | `ul[data-slot=file-upload-item-group][data-testid=file-upload--item-group]` > `li[data-slot=file-upload-item][data-testid=file-upload--item]` > name `span[data-slot=file-upload-item-name]` (an Ark tooltip trigger: `data-scope=tooltip data-part=trigger data-state=closed`), description `span[data-slot=file-upload-item-description]`, `div[data-slot=file-upload-item-actions]` | probe |
| U1 row actions | Replace `aria-label="Replace {name}"`, Delete `aria-label="Delete {name}"`, test ids `…--item-replace-trigger` / `…--item-delete-trigger` / `…--item-action`; each is an Ark tooltip trigger (`data-state`, `id="tooltip:…:trigger"`). Multiple mode adds `input[data-slot=file-upload-item-replace-input][hidden][type=file][tabindex=-1][aria-hidden=true]` per row | probe |
| U1 StoredFile | Group `data-testid="stored"`; parts `stored--item`, `stored--item-name`, `stored--item-description`, `stored--item-action`, `stored--item-delete-trigger` (`aria-label="Detach artifact"`) | probe |
| U1 keyboard | Tab reaches the dropzone first; Enter opens the chooser (`isMultiple` false); Space opens it | probe; FC:111-117 |
| U2 pick | `Files` (maxFiles 3): pick `a.txt` → `onValueChange([a.txt])`, one row, hidden `files` = `a.txt:1500`. Pick `b, c` → `onValueChange([a, b, c])` (appends), hidden `files` = all three | probe; FMa:142-147 |
| U2 at the limit | Dropzone `aria-disabled="true"` `data-disabled`, no `tabindex`. Re-pick `a.txt` → `onFileReject(a.txt = FILE_EXISTS)`, no value change | probe; FU:36 |
| U2 single | `SingleFileChosen`: `defaultValue` written to the hidden input at mount (`policy.wasm`). Picking `other.wasm` replaces: one row, hidden `files` = `other.wasm` | probe; DS FileUpload.tsx:229-233 |
| U3 drag-over | `dragover` on the dropzone: `preventDefault`ed; root and dropzone `data-dragging=""`; `dragleave` clears it | probe; FC:130-149 |
| U3 drop | A drop on the dropzone is `preventDefault`ed and `data-dragging` clears. A script-made `DataTransfer` adds **no** file in Chromium: Zag reads files through `webkitGetAsEntry()`, which returns null for synthetic items. That drops are accepted is from source and the DS jsdom test (`FileUploadPickers.test.tsx` "lists dropped file") | probe; FC:150-160, DT:2-28 |
| U3 drop on a row | `Multiple`: `dragover` and `drop` on a row are `preventDefault`ed by the DS root handler; rows unchanged | probe; DS FileUpload.tsx:265-279 |
| U3 page guard | Enabled component: `dragover` and `drop` on `body` are `preventDefault`ed. `Disabled`: `body` not guarded; a `dragover` on the dropzone is swallowed by the root handler, no `data-dragging` | probe; DS FileUpload.tsx:249-260 |
| U3 dropEffect | Reads back `none` from a script-made `DataTransfer` in every case; Zag sets `copy` on the accepting dropzone (FC:136), the DS root sets `none` (DS FileUpload.tsx:271). Not measurable here | source |
| U4 Validation (`accept='.so,.dylib'`, 32 KB) | Hidden input `accept=".so,.dylib"`. Pick `evil.exe`: error `{"tag":"div","id":"_r_1_","role":"alert","data-slot":"file-upload-error","data-testid":"file-upload--rejections"}`; one row `div.flex.gap-4` with the `OctagonAlert` svg (`aria-hidden`) and the text `evil.exe — Not a .so / .dylib file`. Dropzone `data-invalid=""` `aria-describedby="_r_1_"`; the root gets no `data-invalid` | probe; DS lib/formatRejection.ts |
| U4 messages | `big.so` (40 KB): `big.so — Too large: 40 KB; the limit is 32 KB`. `big.exe` (40 KB): two rows, type then size. Multiple duplicate: `a.txt — Already added`. 1 held + 3 picked at `maxFiles=3`: `onFileReject` with all three `TOO_MANY_FILES`, three rows `b.txt — Too many files; the limit is 3` …, the held row stays | probe |
| U4 clear | A good pick (`ok.dylib`) removes the error element and the dropzone's `data-invalid` / `aria-describedby` | probe |
| U4 rejected pick after a good one | Rows keep `ok.dylib`, but the hidden input's `files` is **`bad.txt`**: Zag writes the input only when the accepted list changes, so the browser's rejected pick stays in the input and a form would submit it | probe; FMa:142-147. **Oracle bug**, not copied |
| U5 single Delete | Removes the row and empties the hidden input; focus → dropzone (keyboard Enter on Delete: the same) | probe; DS FileUploadItemDeleteTrigger.tsx:19-38 |
| U5 single Replace | Opens the chooser on the main hidden input (`file-upload-hidden-input`, not multiple); picking `new.wasm` replaces the row | probe |
| U5 multiple Replace | Opens the chooser on the row's own `file-upload-item-replace-input`; `swap.lua` takes row 1's place: rows and hidden `files` `swap.lua, headers.lua` | probe; DS FileUploadItemReplaceTrigger.tsx:63-83 |
| U5 multiple Delete focus | Delete row 1 of 2 → focus on the next row's Delete (`Delete headers.lua`). Delete row 2 of 2 → the previous row's Delete (`Delete rules.lua`). Delete the last row → dropzone. `ButtonTrigger`: → the trigger | probe |
| U6 Uploading | Dropzone `aria-disabled="true"` `data-disabled`, no `tabindex`; a click opens nothing. The loading row: `li` `aria-busy="true"` `data-loading=""`; its Delete `aria-label="Cancel upload"`, enabled. Tab goes first to `Replace rules.lua` (the dropzone is skipped) | probe |
| U6 drop while locked | `dragover` `preventDefault`ed, no `data-dragging`; the drop adds nothing | probe |
| U7 row action tooltips | Replace `Replace`, Delete `Delete`, Action = its string `aria-label` (`Download policy.wasm`), loading Delete `Cancel upload`. Open ~405-422 ms after the pointer arrives (Zag default 400 ms); `role=tooltip`, `data-placement="top"`, test id `{trigger}--tooltip`; the trigger gets `aria-describedby` = the content id while open. Keyboard focus opens it too. A disabled Delete: no tooltip | probe |
| U7 long name | `scrollWidth` 458 > `clientWidth` 260. **The first hover never opens the tooltip** (closed after 2.3 s). A second pointer move inside opens it after ~385 ms: text = the full name, `data-placement="bottom"`, test id `file-upload--content` (the OverflowTooltip content slot, not `--item-name--tooltip`). A short name never opens it | probe; DS OverflowTooltip/OverflowTooltipTrigger.tsx (measures on `pointerenter`, after which the Ark tooltip has already ignored that enter). **DS bug**, not copied; the DS e2e works around it by nudging the pointer (`FileUpload.e2e.ts:117-122`) |
| U8 FormSubmission | Empty submit: Field `data-invalid`, `FieldError` `Attach a file`; the trigger gets `data-invalid=""`; hidden input `required` `name="artifact"` `id` = the Field control id. Pick `art.bin` (2 KB) → the error goes (`onValueChange` resets it). Submit → `Submitted: art.bin (2 KB)`; `FormData` `artifact` = `File:art.bin:2048`. After Delete: `artifact` = an empty `File` (name `""`, size 0) | probe |
| U8 defaultValue in the form | `SingleFileChosen` hidden `files` = `policy.wasm:49152` at mount | probe |

## Field (F10)

`inputs-field--basic` and `inputs-field--number-inputs`, as 6b's F rows (6b F1-F4 attribute shapes hold).

| Row | Value | Source |
|---|---|---|
| F10 Basic layout | `form` > `div[data-slot=field-group]` > `fieldset[data-slot=field-set]` with `legend[data-slot=field-legend][data-variant=legend]` and `p[data-slot=field-description]` (a FieldSet's own description: no id, no `data-scope`) > groups of `div[data-scope=field][data-part=root][role=group][data-slot=field]`. Orientation `vertical`, except the two checkbox Fields and the last Field (buttons), which are `horizontal` | probe |
| F10 Basic Inputs | `Name on Card`: input `id="_r_0_"`, `aria-invalid="false"`, `aria-disabled="false"`, `data-part="input"`, no describedby. `Card Number` (own `id='checkout-7j9-card-number-uw1'`, `FieldLabel htmlFor` the same): label `for` = that id, input `required` `aria-describedby="field::_r_1_::helper-text"`. `CVV`: `required`, no description | probe |
| F10 Basic Selects | `Month` / `Year`: hidden `select` `aria-hidden="true"` `id` = control id `tabindex="-1"` `aria-labelledby` = label id; trigger `role=combobox` `aria-labelledby` = label id, `aria-invalid="false"` `aria-required="false"`, `aria-controls="select:_r_3_:content"`, which **dangles** while closed (the content is not mounted) | probe |
| F10 Basic NumberInput | `Amount`: input `id="_r_7_"` = control id, `value="1000"`, no description (none in the story); triggers `aria-controls="_r_7_"` | probe |
| F10 Basic Checkbox / Radio / Textarea | Checkbox input `id` = control id, `aria-labelledby="field::_r_9_::label"`, `aria-invalid="false"`. Radios `radio-group:_r_c_:radio:input:{value}`, `name="_r_c_"`; the radio group's `aria-labelledby="radio-group:_r_c_:label"` **dangles** (no RadioGroupLabel). Textarea `id` = control id, `data-part="textarea"`, no `data-slot` | probe |
| F10 Basic buttons | Submit `type="submit"`, Cancel `type="button"`; no Field attrs | probe |
| F10 Basic label clicks | Name, Card, CVV, Amount → the input; Month, Year → the select trigger, listbox stays closed; checkbox and radio labels → the input; Comments → the textarea | probe |
| F10 Basic ids | No duplicate id. Dangling: the two Select `aria-controls` (closed) and the radio group `aria-labelledby` | probe |
| F10 NumberInputs | `fieldset[data-slot=field-set]` > legend `Product Details`, `p[data-slot=field-description]` > `field-group` > three vertical Fields, each: label `for` = control id; NumberInput input `id` = control id + `aria-describedby` = its helper; triggers `aria-controls` = control id; helper `p#field::…::helper-text`. Quantity's decrement `disabled` at `min=1`. No duplicate id, no dangling reference | probe |
| F10 page error | Leaving `inputs-field--basic` logs `Cannot assign to read only property 'focus' of object '#<HTMLElement>'` from react-aria's `tearDownWindowFocusTracking` on `beforeunload`: the artifact 6b I3 traced. Not reproduced | probe |

## DS / Ark / Zag bugs found here, not copied

1. **N11 `onValueInvalid` fires on the way back into range**: Zag watches `isOutOfRange` in both directions (NM:101-103), and the reason is computed from the new, in-range value. 57 → ArrowUp → 10 reports `rangeUnderflow` with `10`. The lab fires it only when the value goes out of range, with the right reason.
2. **N11 `onValueCommit` after a blur clamp reports the value from before the clamp** (`42`, while the field shows `10`). `onFocusChange(false)` reports `42` too. The lab reports the committed value.
3. **N14 no `aria-errormessage`** on a NumberInput in an invalid Field with a mounted `FieldError` (Ark's number input never maps it). The lab wires it as the 6b Input does (R70).
4. **N9 `data-focus` with no DOM focus** after a stepper click with `focusInputOnChange={false}`. The lab shows `data-focus` only while focus is inside.
5. **U4 rejected pick stays in the hidden input**, so a form submits the rejected file. The lab rewrites the hidden input from the accepted list after every pick.
6. **U7 OverflowTooltip misses the first hover.** The lab OverflowTooltip (R75) measures before the tooltip decides.
7. **N8 story quirk**: `NumberInputs` gives the percent field `max={100}`, which is 10,000% (blur clamps `33,333%` to `10,000%`), while its description says "from 0% to 100%". A story bug. The lab story keeps DS's props so the oracle compares, and names it.

Look-affecting quirks to copy 1:1: none new. `aria-label="dropzone"` under an `aria-labelledby` (U1) changes no accessible name; the FileUpload task decides whether to keep it.
