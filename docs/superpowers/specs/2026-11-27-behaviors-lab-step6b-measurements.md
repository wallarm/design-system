# Behaviors Lab step 6b: DS Field, inputs and wired-control measurements

Measured in headless Chromium (Playwright 1.63, macOS, viewport 1400×900) against Storybook :6007.
Ark `@ark-ui/react` 5.39.2, Zag 1.43.3, as in step 5.

Stories: `inputs-field--inputs` (the probes load no other Field story; a later check over the
real Field stories `basic`, `textareas`, `fieldset`, `switches`, `radios`, `checkboxes`,
`number-inputs` and `selects` found no duplicate id, and one dangling reference, W4), `inputs-input--{basic,sizes,focused,disabled,with-value,with-error}`,
`inputs-textarea--{basic,disabled,with-error,auto-resize}`,
`inputs-passwordinput--{basic,with-field,with-error,with-requirements,disabled,sizes}`. The DS stories
cover few Field states, so most F and W rows come from a scratch story (`Zz Probe 6b`, deleted after the
run, never committed) that puts DS controls in DS Fields with fixed ids (`<Field id='inv'>` and so on).
The SSR row comes from a scratch Rstest file (`renderToString`, also deleted).

Sources:

- **UF**: `node_modules/.pnpm/@ark-ui+react@5.39.2_…/node_modules/@ark-ui/react/dist/components/field/use-field.js`
- **UFS**: the same dir, `fieldset/use-fieldset.js`
- **CC**: `@zag-js/checkbox@1.43.3/dist/checkbox.connect.mjs`
- **TM**: `@zag-js/tooltip@1.43.3/dist/tooltip.machine.mjs`
- **DS**: `packages/design-system/src/components/`

"Probe" means a Playwright run of `$SP/field-probe-6b.cjs` and `$SP/field-probe-6b-extra.cjs`
(not committed). Attribute sets are the element's attributes as JSON; `class` and the visually-hidden
`style` are dropped unless the row is about them.

## Rulings checked against these numbers

| Ruling | Measured | Result |
|---|---|---|
| R55 Ark DOM | Ids `field::<id>`, `::label`, `::helper-text`, `::error-text`, control `<id>`; describedby is the description only; errormessage only when invalid and mounted; data attrs `""` (F1-F4). No DS selector reads `data-scope=field` or a field part (F9) | holds |
| R56 `undefined` erases | Select in a `disabled` Field with no `disabled` prop: trigger enabled and opens on click, hidden select not disabled (W1) | holds: oracle bug, not copied |
| R57 own id | `<Input id='mine'>`: label `for="ownid"` names no element; a label click focuses nothing (F3, I4) | holds: dangling `htmlFor` is an Ark bug |
| R58 inheritance | A Field in a disabled fieldset-mode Field gets `data-disabled` and a disabled input; RadioGroup takes `disabled` from the fieldset-mode Field and nothing from a `div` Field (F6, W4) | holds |
| R59 fieldset mode | `aria-labelledby="fieldset::<id>::legend"` names no element: the legend has no id. `aria-describedby` = error then helper. `required` and `readonly` leak onto `<fieldset>` (F6, F8) | holds |
| R61 quirks | `FieldIndicator` has no `aria-hidden`; `FieldAction` is `type=submit` and submits its form; Input/Textarea/PasswordInput render `aria-invalid` / `aria-disabled` as `"true"`/`"false"` (F7, I1) | holds |
| R63 PasswordInput | Toggle `tabindex=-1`: Tab from the input skips it. Labels `Show password` / `Hide password`. Tooltip after 404 ms (I3) | holds |
| R64 search input | DS `SelectSearchInput` in a Field takes the field's control id (`sels`, the hidden select's id too: 2 elements) and its describedby (W6) | **measured: DS bug**. The lab fences it |
| R65 Select | Trigger: `aria-labelledby` = label id, `aria-invalid`, `aria-required`, **no** describedby. Hidden select: control id, `aria-labelledby`, `aria-describedby` = helper only. Label click focuses the trigger, does not open (W1) | holds; note the trigger renders `aria-invalid="false"` / `aria-required="false"` when off |
| R66 Checkbox/Switch | Hidden input takes control id, describedby, `required`, `aria-invalid`. The checkbox **label part takes the field's label id** `field::<id>::label` (W2). `readOnly` blocks click and Space, keeps focus, no `aria-readonly` (W3) | holds; W2 decides: Ark duplicates the label id when a `FieldLabel` is present, the lab does not copy it |

No measured value overrides a planning default.

## Field (F)

| Row | Value | Source |
|---|---|---|
| F1 root plain | `{"tag":"div","data-scope":"field","data-part":"root","id":"field::plain","role":"group","data-testid":"plain","data-slot":"field","data-orientation":"vertical"}` | probe; UF getRootProps |
| F1 root `invalid` | as plain plus `"data-invalid":""` | probe |
| F1 root `disabled` | as plain plus `"data-disabled":""` | probe |
| F1 root `readOnly` | as plain plus `"data-readonly":""` | probe |
| F1 root `required` | as plain: **no** `data-required` on the root | probe; UF getRootProps |
| F1 root class | `data-[invalid=true]:text-text-danger` (DS Field.tsx:10) never matches: Ark renders `data-invalid=""`. A dead selector, copied (R61) | DS Field/Field.tsx |
| F2 label plain | `{"tag":"label","data-scope":"field","data-part":"label","id":"field::plain::label","for":"plain","data-testid":"plain--label","data-slot":"field-label"}` | probe; UF getLabelProps |
| F2 label `required` / `disabled` / `invalid` | adds `"data-required":""` / `"data-disabled":""` / `"data-invalid":""` | probe |
| F3 control, description | `{"tag":"input","aria-invalid":"false","id":"plain","data-scope":"field","data-part":"input","aria-disabled":"false","data-slot":"input","aria-describedby":"field::plain::helper-text"}` | probe |
| F3 control, no description | as above without `aria-describedby` | probe |
| F3 control, invalid + description + error | `"aria-invalid":"true","data-invalid":"","aria-describedby":"field::inv::helper-text","aria-errormessage":"field::inv::error-text"`; the error is **not** in describedby | probe; UF:75-95 |
| F3 control, invalid + error, no description | `aria-errormessage` only, no `aria-describedby` | probe |
| F3 control, valid + mounted error | neither `aria-errormessage` nor `aria-describedby`; `aria-invalid="false"` | probe |
| F3 control, `disabled` / `readOnly` / `required` | `disabled` + `aria-disabled="true"` / `readonly` + `data-readonly=""` / `required` + `data-required=""` | probe |
| F3 control, own id | `<Input id='mine'>`: `id="mine"`, label still `for="ownid"`, which names no element | probe |
| F4 description | `{"tag":"p","id":"field::plain::helper-text","data-scope":"field","data-part":"helper-text","data-testid":"plain--description","data-slot":"field-description"}`; no role, no `aria-live` | probe; DS Field/FieldDescription.tsx |
| F4 error | `{"tag":"div","id":"field::inv::error-text","data-scope":"field","data-part":"error-text","data-testid":"inv--error","role":"alert","data-slot":"field-error"}`; Ark's `aria-live` dropped; rendered when the field is valid too, same attrs | probe; DS Field/FieldError.tsx |
| F5 SSR | `renderToString` of the Inputs story's two Fields and an invalid Field with an error: no `aria-describedby`, no `aria-errormessage` on any input | scratch Rstest |
| F5 first commit | The input's attach-time ref sees `aria-describedby` null. The `useSafeLayoutEffect` presence check sets state, and the second commit (before paint) has `field::…::helper-text` and `aria-errormessage` | scratch Rstest; UF:22-41 |
| F5 description mounted later | Before: no describedby. When the `<p>` is inserted the input still has none; Ark's `MutationObserver` sets state and one later commit writes `aria-describedby` (1 attribute mutation). Inputs story in the browser: both inputs have describedby at first paint | probe |
| F6 fieldset root, invalid | `{"tag":"fieldset","data-scope":"fieldset","data-part":"root","data-invalid":"","aria-labelledby":"fieldset::fs::legend","role":"group","data-testid":"fs","data-slot":"field","data-orientation":"vertical","aria-describedby":"fieldset::fs::error-text fieldset::fs::helper-text"}`; the root has no `id` | probe; UFS |
| F6 `aria-labelledby` | `document.getElementById("fieldset::fs::legend")` is null: dangles | probe |
| F6 description / error | `fieldset::fs::helper-text` / `fieldset::fs::error-text`, `data-scope="fieldset"`; error `role=alert`, no `aria-live` | probe |
| F6 `disabled required readOnly` | `"disabled":"","data-disabled":"","required":"","readonly":""` on the `<fieldset>`: `required` and `readOnly` leak | probe |
| F6 checkbox in the group | Own ids (`checkbox:_r_1_:input`, `aria-labelledby` its own label). Invalid fieldset: `aria-invalid="true"` on the input, `data-invalid` on the root. Disabled fieldset: `disabled` input, `data-disabled` root | probe |
| F6 `FieldLabel` in a fieldset-mode Field | `{"tag":"label","data-testid":"fsd--label","data-slot":"field-label"}`: no id, no `for`, no data attrs (no field context) | probe |
| F6 nested Field | A Field inside a disabled fieldset-mode Field: root `data-disabled`, input `disabled` + `aria-disabled="true"` | probe; UF:12 |
| F7 `FieldIndicator` required | text `*`, color `rgb(231, 0, 11)` (`text-text-danger`), no `aria-hidden`, no `data-slot` | probe |
| F7 `FieldIndicator` not required | text `(Optional)`, color `rgb(69, 85, 108)` (`text-text-secondary`) | probe |
| F7 `FieldAction` | `<button>` with no `type` attribute: `.type === "submit"`; a click submits the enclosing form (1 submit) | probe |
| F8 `FieldLegend` in fieldset mode | `{"tag":"legend","data-testid":"fs--legend","data-slot":"field-legend","data-variant":"legend"}`: no id, so the root's `aria-labelledby` dangles | probe |
| F9 selectors | `grep -rnE "data-scope=field\|data-part=" packages/design-system/src/components` (no tests, stories, e2e): no `data-scope=field` / `fieldset` anywhere; the `data-part` selectors are all scoped to other components (checkbox, radio-group, select, number-input, toast, drawer, scroll-area, …). None reads a field part | grep |

## Inputs (I)

| Row | Value | Source |
|---|---|---|
| I1 Input default | class `flex w-full px-12 rounded-8 border bg-component-input-bg font-sans text-sm text-text-primary placeholder:text-text-secondary placeholder:text-sm shadow-xs transition-[color,border,box-shadow] focus-visible:outline-none focus-visible:ring-3 disabled:aria-disabled:cursor-not-allowed disabled:aria-disabled:opacity-50 border-border-primary hover:not-disabled:border-component-border-input-hover focus-visible:not-disabled:border-border-strong-primary focus-visible:ring-focus-primary h-36 py-8`; `aria-invalid="false" aria-disabled="false" data-slot="input"` | probe |
| I1 sizes | `h-36 py-8` / `h-32 py-6` / `h-24 py-2` (default, medium, small) | probe |
| I1 disabled | `disabled=""`, `aria-disabled="true"` | probe |
| I1 error | `aria-invalid="true"`; border classes `border-border-strong-danger hover:not-disabled:border-border-strong-danger hover:not-disabled:outline-none hover:not-disabled:ring-3 hover:not-disabled:ring-focus-destructive-hover focus-visible:ring-focus-destructive` | probe |
| I2 Textarea wrapper | `<div class="relative" data-slot="textarea">`; textarea class = Input default + `[scrollbar-width:thin] min-h-[76px]`, still `h-36 py-8` | probe |
| I2 resize glyph | `svg`, class `icon-inherit w-12 h-12 absolute bottom-0 right-0 text-icon-secondary pointer-events-none`, `viewBox="0 0 12 12"`, `aria-hidden="true"`, path `M6 8L8 6M8 3L3 8` stroke `currentColor`, round cap; 12×12. Absent in auto-resize | probe; DS Textarea/Textarea.tsx |
| I2 AutoResize (`minRows=1 maxRows=5`) | `rows="1"`, class ends `resize-none`. Heights: empty 38 px, 1 line 38 px, 3 lines 78 px, 7 lines 118 px (= 5 rows) with `overflow-y: auto`; `hidden` below the max | probe |
| I3 toggle | `{"tag":"button","type":"button","tabindex":"-1","aria-label":"Show password","class":"cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 flex"}` plus Ark tooltip-trigger attrs; `disabled` when the input is | probe |
| I3 keyboard | Tab from the input goes past the toggle (to `body` in the story) | probe |
| I3 tooltip | Opens 404 ms after the pointer arrives (Zag default `openDelay: 400`; DS passes none). `role=tooltip`, text `Show password`, `data-placement="bottom"` | probe; TM:20 |
| I3 click on the toggle | type becomes `text`, `aria-label` and tooltip text become `Hide password`; focus moves to the toggle button (Chromium focuses a clicked `tabindex=-1` button), with or without the input focused first | probe |
| I3 group | `data-slot="password-input" data-size="default" role="group"`, InputGroup classes, `h-36` | probe |
| I3 WithError story | `error` on the input, the Field is not `invalid`: `aria-invalid="true"` but no `aria-errormessage`, so `FieldError` is not wired. DS story quirk | probe |
| I3 page error | Every PasswordInput story logs `Cannot assign to read only property 'focus' of object '#<HTMLElement>'` on load. Traced in step 6b Task 8: it appears only after navigating from a page that loaded Ark (Zag's `beforeunload` teardown); a fresh load of any story logs nothing. A Zag/Storybook artifact, not reproduced | probe |
| I4 label click | Focuses the input (`id="plain"`). With an own `id`, focus stays on `body` (R57) | probe |

## Wired controls in a DS Field (W)

| Row | Value | Source |
|---|---|---|
| W1 trigger | `{"tag":"button","id":"select:_r_1_:trigger","type":"button","role":"combobox","aria-controls":"select:_r_1_:content","aria-expanded":"false","aria-haspopup":"listbox","data-state":"closed","aria-invalid":"true","aria-required":"true","aria-labelledby":"field::sel::label","data-invalid":"","data-placeholder-shown":""}`; no `aria-describedby`, no `aria-errormessage`. Not invalid/required: `aria-invalid="false"`, `aria-required="false"` | probe |
| W1 hidden select | `{"tag":"select","required":"","aria-hidden":"true","id":"sel","tabindex":"-1","aria-labelledby":"field::sel::label","aria-describedby":"field::sel::helper-text"}`; no `aria-errormessage` though invalid | probe |
| W1 select root | `data-invalid=""`, own id `select:_r_1_` | probe |
| W1 label click | Focus on the trigger; the content stays closed | probe |
| W1 disabled Field, no `disabled` prop | Trigger has no `disabled`/`data-disabled`, hidden select not disabled, a click opens it (R56) | probe; DS Select/Select.tsx |
| W2 checkbox hidden input | `{"id":"cb","required":"","aria-labelledby":"field::cb::label","aria-invalid":"true","type":"checkbox","aria-describedby":"field::cb::helper-text"}` | probe |
| W2 checkbox root | `<label id="checkbox:_r_7_" for="cb" data-invalid="" data-required="" data-state="unchecked">` | probe |
| W2 checkbox label part | `<span data-part="label" id="field::cb::label" data-invalid="" data-required="">`: the field's label id. With a `FieldLabel` in the same Field the id would exist twice | probe |
| W2 control part | `id="checkbox:_r_7_:control" aria-hidden="true"`, `data-invalid`, `data-required` | probe |
| W2 switch label part | Takes the field's label id too (Ark `use-switch.js` passes `ids.label: field.ids.label`; Zag `switch.connect` puts `dom.getLabelId` on the label part and the input's `aria-labelledby`), so next to a `FieldLabel` the id exists twice, as the checkbox | Ark/Zag source |
| W3 checkbox `readOnly` | `data-readonly=""` on the root, label, control and indicator (Zag `dataAttrs`; the probe read the root only); the hidden input has **no** `readonly` and no `aria-readonly`. A click leaves it unchecked and focuses the input; Space too | probe; CC:109-112 |
| W3 switch `readOnly` | Same as the checkbox: `data-readonly` on the parts, nothing on the input, click and Space blocked, focus kept | probe |
| W4 RadioGroup in a `div` Field (`disabled invalid`) | Nothing from the Field: own `aria-labelledby="radio-group:_r_7_:label"`, no `aria-disabled`, items enabled, inputs not disabled. The DS renders no radio-group label part, so that id names no element (dangles; also in the real `inputs-field--radios` and `--basic` stories): an oracle quirk | probe |
| W4 RadioGroup in a disabled fieldset-mode Field | `aria-labelledby="fieldset::fsd::legend"` (dangles), `aria-disabled="true"`, `data-disabled`; items `data-disabled`, inputs `disabled` | probe |
| W5 Slider thumb | `role=slider`, `aria-labelledby="field::sl::label"`, `aria-describedby="field::sl::helper-text"`; no `aria-invalid`, no `aria-errormessage` | probe |
| W5 invalid look | Slider root `data-invalid=""`; the thumb's `[[data-invalid]_&]:border-border-strong-danger` gives border `rgb(231, 0, 11)` | probe |
| W5 SliderInput | `id="_r_e_"` (own `useId`, not the field id), `aria-invalid="true"`, `data-invalid=""`, `data-scope="field" data-part="input"`, `aria-describedby="field::sl::helper-text"`, `aria-errormessage="field::sl::error-text"`, `aria-label="Value"`, `inputmode="numeric"`, class `… h-36 py-8 w-48 shrink-0 px-8 text-center tabular-nums` with the danger border | probe |
| W6 Select search input in a Field | While open: `<input id="sels" aria-describedby="field::sels::helper-text" data-slot="input">`; the hidden select also has `id="sels"`, so the id exists twice. Its wrapper: `<div data-slot="search-input" data-testid="sels-select--search-input" role="group">` | probe |
