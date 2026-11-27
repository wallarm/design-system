# Behaviors Lab step 6b (Field, text inputs, wiring): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a lab `Field` family on a kernel `field` / `fieldSet` primitive, lab `Input`, `Textarea` and `PasswordInput`, and every existing lab control (Select, Checkbox, CheckboxGroup, RadioGroup, Switch, Slider, the Select search input, `SliderInput`) wired into the lab Field. Inside a lab Field they produce the DOM a DS control produces inside the DS (Ark) Field, and no Ark is reachable.

**Architecture:**
- **Kernel `field` primitive,** ported from UI SDK `components/field/*` and `foundation/forms/control.ts`, with Ark's output. It keeps UI SDK's two control modes:
  - a **control part**: a lab control reads the field through a React hook, renders the field's control attrs under its own props, and registers its element (UI SDK `adopt`);
  - a **found control**: with no control part registered, the root finds the first control in its subtree (UI SDK `controlSelector` / `findControl`) and writes the attrs onto it (UI SDK `bindFoundControl`, attrs it wrote only).
- **Kernel `fieldSet` primitive** (same file): the native `<fieldset>` the lab Field becomes around a `CheckboxGroup`, as Ark `Fieldset.Root`.
- **Ids are Ark's,** set by the lab through the kernel `ids` option. Mounted-only references come from slot `bind`, as the checkbox primitive's `labelled` / `described`.
- **Inheritance is Ark's,** through React context in the lab, not UI SDK's DOM `watchFieldsets`.
- **Text inputs** are native elements plus the field hook; no text-field primitive (R62).

**Tech stack:** as step 6a: TypeScript, React 19 with React Compiler, Rstest with jsdom, Storybook `storybook:lab` on :6007 as the oracle, probed with headless Playwright.

**Spec (binding):** `docs/superpowers/specs/2026-11-27-behaviors-lab-step6-design.md`, part **6b**, the Field, Fieldset, Input, Textarea, PasswordInput and wiring half. `NumberInput`, `FileUpload`, the content level and the Field stories `Basic` and `NumberInputs` (both hold a `NumberInput`) are `docs/superpowers/plans/2026-11-27-behaviors-lab-step6c-number-file-content.md`.

**Recon** (read the one your task names): `$SP/step6-recon/`:
- `field-ds.md`: the DS Field parts, Ark `useField` / `useFieldset` exactly (§2), each DS control's Field reading (§3), the contract summary;
- `inputs-ds.md` §1–4, §7, §8: Input, Textarea, PasswordInput, InputGroup, what the lab Field must supply, each lab control's form props today;
- `uisdk.md` §1, §2 (input, password): the UI SDK field model and file map;
- `parked.md` §A1: every place a missing lab Field is named today.

The ledger is `.superpowers/sdd/2026-11-27-behaviors-lab-step6b-field-inputs/progress.md` (the executor creates it). Read the 6a ledger (`.superpowers/sdd/2026-11-27-behaviors-lab-step6a-select-completion/progress.md`) for R39–R53 as built.

## Rulings made while planning (spec §5 left them to the builder)

Each ruling that names a Task 1 row is a default. If Task 1 measures something else, the measured value wins and the task records the change in the ledger.

- **R54. Two control modes, UI SDK's.**
  - A lab control is a **control part**. `useFieldControl()` gives it the attrs and a ref, and its own defined props win (R56). React renders every attribute, so nothing fights a DOM write.
  - Any other element is a **found control**: native `<input>`, a DS control or a custom element, found by the root with UI SDK's `controlSelector`.
    - Nested fields are skipped: a match whose nearest bound field root is another field is not this field's control.
    - It is written with UI SDK's `bindFoundControl` rules: a microtask find, a `MutationObserver` on the root (childList, subtree), and removal of only the attrs the field wrote. The author's own attributes are never overwritten.
  - This mode adds wiring Ark does not have: a plain `<input>` in a DS Field gets nothing. It is named in `API.md` as an improvement.
- **R55. Ark's DOM over UI SDK's.** Task 1 rows F1–F9 confirm it.
  - **Ids:** root `field::<id>`, label `field::<id>::label`, description `field::<id>::helper-text`, error `field::<id>::error-text`, control `<id>`, where `<id> = props.id ?? useId()`. Fieldset: legend `fieldset::<id>::legend`, description `fieldset::<id>::helper-text`, error `fieldset::<id>::error-text`. The lab passes these through `ids`; the kernel keeps `partId`.
  - **Control:** `aria-describedby` is the description only, while it is mounted. `aria-errormessage` is the error while it is mounted **and** the field is invalid. `aria-invalid="true"`; native `required`, `disabled`, `readOnly`; `data-invalid`, `data-required`, `data-readonly` as `""`.
  - **Not ported from UI SDK:** validity reading, reveal on submit, browser messages, invalid-focus claim, error announcements, `data-focused` / `data-valid`, `required` read from the control (Ark pushes it). DS Field has none of these, and the parity rule wins.
  - **Ark's `data-scope` / `data-part`** are not rendered, as in every lab component. No DS selector reads them; Task 1 row F9 greps to confirm.
- **R56. Precedence: `own ?? field`, key by key; `undefined` never erases.** Ark spreads `{...field, ...props}`, so `disabled={undefined}` erases the field's value. That is how DS `Select` loses a Field's `disabled` (`field-ds.md` §3). It is an oracle bug, not copied.
  - Slider keeps DS's `error || field.invalid`, as `components/Slider/Slider.tsx:86`. It differs from Input's `??`; that is DS's own split, kept.
- **R57. A control with its own `id` keeps it, and the label's `htmlFor` follows it** (UI SDK `adopt`). With Ark, the label still points at the field id, so `htmlFor` dangles: a named Ark bug.
- **R58. Inheritance, Ark's, through React context.**
  - A Field's `disabled` defaults to an enclosing fieldset-mode Field's `disabled`. Nothing else inherits into a Field.
  - CheckboxGroup and RadioGroup take `disabled` and `invalid` from the fieldset-mode Field. RadioGroup ignores a `div` Field (Ark's radio group reads only the Fieldset).
  - A native `<fieldset disabled>` still disables native controls; the select primitive's `fieldsetDisabled` stays.
- **R59. Fieldset mode.**
  - The lab `Field` renders the `fieldSet` root (`<fieldset>`) when a direct child carries `fieldSlot === 'checkbox-group'`. Detection is `checkContainCheckboxGroup` from `components/Field/utils.ts`, which is Ark-free; the lab CheckboxGroup is already tagged.
  - `aria-labelledby` is the legend id only while a legend is mounted. Ark always writes it, and the DS `FieldLegend` never takes the id, so it dangles: a named Ark bug.
  - `aria-describedby` is the error (invalid and mounted), then the description (mounted), in Ark's order.
  - `required`, `readOnly`, `ids` and `target` are not rendered on the `<fieldset>`. Ark leaks them there: a named bug.
- **R60. The lab `FieldSet` part stays a plain `<fieldset>`,** re-exported from DS. DS `FieldSet` has no context, so a `FieldDescription` inside it wires nothing, and the lab keeps that.
- **R61. DS quirks.**
  - **Copied 1:1** (look or harmless):
    - the dead `data-[invalid=true]` / `group-data-[disabled=true]` selectors (classes copied verbatim);
    - `FieldTitle` keeps `data-slot='field-label'`;
    - `FieldIndicator` has no `aria-hidden`;
    - a consumer `data-testid` on a sub-part is dropped (the slot id wins);
    - Input, Textarea and PasswordInput always render `aria-invalid` and `aria-disabled` as `"true"` / `"false"`.
  - **Not copied** (named bugs):
    - `FieldIndicator` throws outside a Field; the lab renders `(Optional)`;
    - `FieldAction` has no native `type`, so it submits a form; the lab sets `type='button'` unless the consumer passes one;
    - Select erasing the Field's `disabled` (R56);
    - the dangling ids (R57, R59).
  - **Re-exported unchanged** from DS (Ark-free, no change needed): `FieldContent`, `FieldGroup`, `FieldSeparator`, `FieldSet`, `FieldTitle`.
  - **Redrawn:** `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldIndicator` (all reach Ark), `FieldLegend` (it needs the legend slot) and `FieldAction` (for `type`).
- **R62. No text-field primitive.** DS Input and Textarea have no behavior beyond the native element. UI SDK's `filled`, clear, reset and agent actions are not in the oracle.
  - Input and Textarea are native elements plus `useFieldControl`.
  - Textarea keeps DS `useAutoResize` (imported; it is Ark-free).
  - The InputGroup family is re-exported unchanged. Its Ark-Select selectors (`[data-scope=select]`) and its `[data-readonly=true]` selectors stay as named DS gaps (`inputs-ds.md` §4, §9.5).
- **R63. PasswordInput is DS's behavior on the lab Tooltip.**
  - It keeps the `useState` toggle, `tabIndex={-1}` on the toggle, and the `Show password` / `Hide password` labels.
  - UI SDK's hide-on-submit, Caps Lock, `aria-pressed` and selection restore are not in the oracle and are not ported.
  - The DS story text says the toggle is reachable by keyboard, which is false. The lab story overview names it.
- **R64. Search inputs.**
  - `SelectSearchInput` and `SliderInput` render the lab `Input`.
  - `SelectSearchInput` is fenced from the Field: it renders inside `FieldControlScope value={null}`, so it never takes the field's control id or describedby. Task 1 row W6 measures whether DS's search input does. If it does, it duplicates the hidden select's id: a named DS bug.
  - `SliderInput` keeps DS's `useId` default (`components/Slider/SliderInput.tsx:42`), so it takes the field's describedby and invalid but not the field's id.
  - `DropdownMenuInput` is not in spec §2 and stays as it is.
- **R65. Select in a Field, Ark's DOM plus the trigger description.**
  - The control id goes to the hidden select, so `FieldLabel htmlFor` names it, and the R22 focus forwarding takes the click to the trigger.
  - The trigger gets `aria-labelledby` = the label id (while mounted), and `aria-invalid` and `aria-required`.
  - The hidden select gets `aria-describedby`.
  - Ark gives the visible trigger no description, so a screen reader never hears `FieldDescription`. That is a clear bug: the lab also puts `aria-describedby` and `aria-errormessage` on the trigger, and names it. Task 1 row W1 records Ark's DOM.
  - The lab `id` prop stays: it is the trigger's id outside a Field, and an override inside one (R56/R57).
- **R66. Checkbox and Switch in a Field, Ark's.**
  - The hidden `<input>` takes the control id and describedby, plus `disabled`, `required`, `invalid` (`aria-invalid` on the input, `data-invalid` on the parts) and `readOnly`.
  - The kernel `checkbox` gets `invalid?` and `readOnly?` options. `readOnly` blocks the toggle and keeps focus, as Zag (Task 1 row W3).
  - Inside a CheckboxGroup, a checkbox takes nothing from the Field (DS passes `ids: {}`), so every checkbox keeps its own id.
  - If Ark gives the checkbox label the field's label id (`ids.label`), the lab does not copy a duplicate id. Task 1 row W2 decides.

## Global Constraints

- **Branch, commits, stash, e2e, license, UI SDK clone, no new dependency, no Ark/Zag reachable, figma, stories:** exactly as the step-5 plan's Global Constraints (`docs/superpowers/plans/2026-11-26-behaviors-lab-step5-select.md`).
  - Commits use type `refactor|test|docs|build|chore`, never `feat` or `fix`.
  - The header is ≤ 100 characters.
  - The body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Use `git add -f` under `docs/superpowers/`. Never run the repo's e2e suites.
- **`$SP`** = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`. The UI SDK clone is `$SP/uisdk` at `220c1a0`. Re-clone it as the step-5 plan says if it is gone.
- **Ported file header:** `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` Each ported file also gets a line in `packages/behaviors/THIRD_PARTY_NOTICES.md`. A file written from scratch gets no header.
- **Parity:** Field and inputs are checked against DS `Field`, `Input`, `Textarea` and `PasswordInput`. Each wired control is checked against its DS counterpart inside the DS Field.
  - Do not copy a clear oracle bug. Name it in the story overview, in the component's `API.md` and in the report. New ones here: R56, R57, R59, R61, R64 (if measured) and R65.
- **Stories:**
  - Lab above, the DS story below (`DsStories.<Name>`, as the other lab stories).
  - Overlays start closed.
  - No local wrapper components.
  - No inline arrow callbacks in JSX: named handlers before `return`, and module-level helpers.
  - Lab story title `Behaviors Lab/Components/<Name>`.
- **No hand memo** (`useMemo`, `useCallback`, `memo`): DS `useAutoResize`'s `useCallback` stays in DS. The lab imports the function, not a copy.
- **Not built here:** NumberInput, FileUpload, the content level, Field stories `Basic` / `NumberInputs` (all 6c); DateInput, TimeInput, InputOTP, SegmentedControl wiring (spec non-goal); `DropdownMenuInput` (R64); a text-field primitive (R62).
- **Gates** (from the repo root). Each must exit 0:
  - `pnpm --filter @wallarm-org/behaviors exec rstest run`
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors build`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`
  - `pnpm --filter @wallarm-org/design-system exec rstest run src/lab src/patternBaseline.test.tsx`. This includes the no-Ark gate `src/lab/noArk.test.ts`.
  - `pnpm --filter @wallarm-org/design-system typecheck`. Run it after the behaviors build.
  - `pnpm --filter @wallarm-org/design-system compiler:audit`, with 0 bailouts.
  - `pnpm exec biome check packages/behaviors packages/design-system/src/lab`. Read its full output.

## Review Focus

1. **Mounted-only references.**
   - Mounting a `FieldDescription` after the control adds `aria-describedby`, and unmounting it removes the attribute.
   - `aria-errormessage` appears only while the field is invalid and a `FieldError` is mounted.
   - No idref ever names a missing element.
   - Pinned in Task 2 (`references only mounted parts, and follows mount and unmount`) and Task 4 (`no lab Field reference dangles`).
2. **Found control vs control part.**
   - With a lab control inside, the root writes nothing to the DOM.
   - A native `<input>` gets the attrs.
   - An author's own `aria-describedby` survives, and the field's ids are appended after it.
   - Removing the field removes only what it wrote.
   - Pinned in Task 2 (`a found control keeps its own attributes and loses only the field's`).
3. **Precedence.**
   - `<Input error={false} disabled={false}>` in an invalid, disabled Field is valid and enabled.
   - `<Select>` with no `disabled` prop in a disabled Field is disabled (R56).
   - Pinned in Task 4 and Task 7 (`a Select with no disabled prop inherits the Field's`).
4. **CheckboxGroup fieldset.**
   - Every checkbox keeps its own input id, and a click checks only that one.
   - The fieldset's `aria-describedby` holds the error first, then the description.
   - Pinned in Task 6 (the DS Field.test ports).
5. **Label click.**
   - It focuses an Input.
   - It toggles a Checkbox or Switch.
   - It moves focus to a Select's trigger, never to the hidden select.
   - Pinned in Task 4, 6 and 7 (`clicking the FieldLabel …`).

---

### Task 1: Measure the DS Field and inputs

**Files:** create `docs/superpowers/specs/2026-11-27-behaviors-lab-step6b-measurements.md` and `$SP/field-probe-6b.cjs` (not committed).

- [ ] **Step 1:** check that `curl -sf http://localhost:6007/iframe.html` answers. If it does not, report NEEDS_CONTEXT; the controller starts `storybook:lab`.
- [ ] **Step 2:** probe headless with the repo's `playwright`. Stories:
  - `inputs-field--{basic,inputs,textareas,fieldset,switches,radios,checkboxes,number-inputs,selects}`;
  - `inputs-input--*`, `inputs-textarea--*`, `inputs-passwordinput--*`.

  Story ids: check with `index.json`, and use spaced story names (`Number Inputs`) where the helper needs them.
- [ ] **Step 3:** record one row per item, with its value and source (probe, or Ark/Zag file:line). Dump each attribute set as JSON.
  - **Field (F):**
    - F1: the root's attributes (`id`, `role`, `data-*`), plain and with `invalid`, `disabled`, `readOnly`;
    - F2: label `id`, `htmlFor` and `data-*`;
    - F3: the control's attributes in a Field with a description, without one, invalid with an error, valid with an error;
    - F4: the error and description `id`s, the `role`, `aria-live`;
    - F5: when `aria-describedby` appears after the description mounts late (first commit or a later one; a `renderToString` of the Inputs story);
    - F6: the fieldset-mode root (Checkboxes in a CheckboxGroup): `aria-labelledby`, `aria-describedby` order, `disabled`, leaked attributes;
    - F7: the `FieldIndicator` text and color, required and not; `FieldAction` `type`;
    - F8: `FieldLegend` inside a fieldset-mode Field: is the id taken?
    - F9: `grep -rn 'data-scope=field\|data-part=' packages/design-system/src/components` outside tests: confirm no selector reads them (R55).
  - **Inputs (I):**
    - I1: Input classes and attrs per story (`aria-invalid`, `aria-disabled` values);
    - I2: Textarea wrapper and resize glyph; `AutoResize` heights after typing 1, 3 and 7 lines;
    - I3: PasswordInput toggle `tabIndex`, `aria-label`, tooltip open delay and text, focus after a click on the toggle;
    - I4: a `FieldLabel` click on an Input (focus).
  - **Wired controls in a DS Field (W)**, from the stories, plus a scratch story if one is missing (not committed):
    - W1: Select: trigger `aria-labelledby`, `aria-describedby` (absent?), `aria-invalid`, `aria-required`; hidden select `id` and describedby; where focus lands on a label click; Field `disabled` with no Select `disabled` prop (R56);
    - W2: Checkbox: the hidden input's `id` and describedby, the label part's `id` (is it the field's label id?), `aria-invalid`, `data-invalid`;
    - W3: Checkbox / Switch `readOnly` from the Field: does a click toggle; `aria-readonly`;
    - W4: RadioGroup in a `div` Field and in a fieldset-mode Field: `aria-labelledby`, disabled;
    - W5: Slider: thumb `aria-labelledby`, `aria-describedby`; `invalid` look; SliderInput `id`;
    - W6: Select WithSearch in a Field: the search input's `id` and describedby (R64).
- [ ] **Step 4:** commit `docs(behaviors): record DS Field, input and wired-control measurements` (`git add -f`).

### Task 2: Kernel `field` and `fieldSet` primitives (UI SDK port)

**Files:**
- Create `packages/behaviors/src/primitives/field/{fieldPrimitive.ts,Field.tsx,Field.test.tsx}` and `packages/behaviors/src/behaviors/formControl.ts`.
  - `formControl.ts` ports `foundation/forms/control.ts`: `controlSelector` and `findControl`, with the selector narrowed to our controls (`input:not([type=hidden])`, `select`, `textarea`, `[role=checkbox|switch|radiogroup|combobox|slider|spinbutton|textbox|listbox]`).
- Modify `src/index.ts`, `react/primitives.ts` and `THIRD_PARTY_NOTICES.md` (from `components/field/field.ts`, `field-attrs.ts` and `field-set.ts`, and from `foundation/forms/control.ts`).

**Interfaces:**
- Produces:
  ```ts
  export interface FieldOptions {
    disabled?: boolean; invalid?: boolean; readOnly?: boolean; required?: boolean;
    ids?: Ids<'root' | 'label' | 'description' | 'error' | 'control'>;
  }
  export interface FieldState {
    disabled: boolean; invalid: boolean; readOnly: boolean; required: boolean;
    /** Mounted parts (bind), so references never dangle. */
    labelled: boolean; described: boolean; errored: boolean;
    /** The registered control part's own id (R57), else null: the control id is `id('control')`. */
    controlId: string | null;
  }
  /** Ark `getControlProps`: what a control part renders (R55). */
  export function fieldControlAttrs(state: FieldState, id: (slot: string) => string): Attrs;
  export const field: Primitive<FieldOptions, FieldState, FieldApi, …>;
  export interface FieldApi { adopt(el: HTMLElement): () => void }  // registers a control part
  export interface FieldSetOptions { disabled?: boolean; invalid?: boolean; ids?: Ids<'legend' | 'description' | 'error'> }
  export interface FieldSetState { disabled: boolean; invalid: boolean; legended: boolean; described: boolean; errored: boolean }
  export const fieldSet: Primitive<FieldSetOptions, FieldSetState, …>;
  ```
- `field` slots:
  - `root`: `id`, `role=group`, and `data-disabled`, `data-invalid`, `data-readonly` as `""`. `bind` runs the found-control mode (R54) while no part is adopted.
  - `label`: `id`, `htmlFor` = `controlId ?? id('control')`, and `data-disabled`, `data-invalid`, `data-readonly`, `data-required`. `bind` sets `labelled`.
  - `description`: `id`, `data-disabled`. `bind` sets `described`.
  - `error`: `id`. `bind` sets `errored`. It has no `aria-live`: the lab adds `role=alert`, as DS.
- `fieldSet` slots:
  - `root`: native `disabled`, `data-disabled`, `data-invalid`, plus `aria-labelledby` and `aria-describedby` by R59;
  - `legend`, `description`, `error`: each sets its mounted flag.
- React (`react/primitives.ts`):
  - `FieldRoot`, `FieldLabel`, `FieldDescription`, `FieldError` and `useFieldState` (`useRoot`);
  - `FieldSetRoot`, `FieldSetLegend`, `FieldSetDescription`, `FieldSetError` and `useFieldSetState`.
- [ ] **Step 1:** tests (`Field.test.tsx`, kernel parts only, no lab):
  - `a label names the control part and a description describes it`;
  - `references only mounted parts, and follows mount and unmount` (Review Focus 1);
  - `aria-errormessage only while invalid and an error is mounted`;
  - `a control part with its own id keeps it, and the label's htmlFor follows it` (R57);
  - `a found native input gets the control attrs` (R54);
  - `a found control keeps its own attributes and loses only the field's` (Review Focus 2: an own `aria-describedby="hint"` becomes `"hint <helper>"`, and back to `"hint"` on unmount);
  - `a nested field's control is not the outer field's`;
  - `fieldSet: legend names it while mounted, describedby is error then helper, native disabled`;
  - `ids option gives Ark's scheme` (`field::x`, `field::x::label`, …).
- [ ] **Step 2:** implement. Run the behaviors gates and commit `refactor(behaviors): add field and fieldset primitives ported from UI SDK`.

### Task 3: Lab Field family

**Files:** create `packages/design-system/src/lab/Field/`:
- `Field.tsx`, `FieldLabel.tsx`, `FieldDescription.tsx`, `FieldError.tsx`, `FieldIndicator.tsx`, `FieldLegend.tsx`, `FieldAction.tsx`;
- `FieldContext.ts`, holding `useField()`, `useFieldControl()`, `FieldControlScope` and `useFieldSet()`;
- `index.ts` (all 12 parts; the 5 of R61 re-exported from `components/Field/*` files, not its index);
- `Field.test.tsx`.

**Interfaces:**
- `Field` props: DS's `FieldProps` minus Ark's `ids`, `target` and `asChild`: `id`, `disabled`, `invalid`, `readOnly`, `required`, `orientation`, `data-testid`, `ref`, and the HTML attributes. `fieldVariants` is copied verbatim from `components/Field/Field.tsx:9-31`.
  - Fieldset mode follows R59, and `disabled` defaults to `useFieldSet()?.disabled` (R58).
- Context:
  - `useField(): FieldContextValue | undefined`, where `FieldContextValue = { disabled; invalid; readOnly; required; ids: { root; control; label; helperText; errorText }; ariaDescribedby?: string }`. The shape is Ark's, so a ported DS reader maps 1:1.
  - `useFieldControl(): { attrs: Attrs; ref: RefCallback<HTMLElement> } | undefined`. It returns `undefined` outside a Field, or under `FieldControlScope value={null}`.
  - `useFieldSet(): { disabled; invalid; ids: { legend } } | undefined`.
- Parts: `FieldLabel` (`label`), `FieldDescription` (`p`) and `FieldError` (`div role=alert`, with `OctagonAlert` and `Text`, always rendered) take the DS classes and test-id slots.
  - Description and error use the Field's slot or, in fieldset mode, the fieldSet's (DS `(field ?? fieldset)`).
  - Outside both, they render without an `id`.
- `FieldIndicator` and `FieldAction` follow R61.
- `TestIdProvider value={testId}` on the root, as DS.
- [ ] **Step 1:** tests:
  - `Field root renders Ark's attributes` (F1, by snapshot of the attribute set);
  - `parts take the DS test-id slots` (`x--label`, `x--description`, `x--error`, `x--indicator`, `x--action`, `x--legend`, …);
  - `a direct CheckboxGroup child makes it a fieldset; a foreign one is found by its slot tag` (DS Field.test, lines 30 and 41);
  - `FieldIndicator outside a Field renders (Optional)` (R61);
  - `FieldAction does not submit a form`;
  - `a Field inherits disabled from a fieldset-mode Field` (R58);
  - `lookParity` against the DS Field for the root, label, description, error and indicator.
- [ ] **Step 2:** implement. Run the DS gates, including `noArk`, and commit `refactor(design-system): add the lab Field family on the field primitive`.

### Task 4: Lab Input and Textarea

**Files:**
- Create `lab/Input/{Input.tsx,index.ts,Input.test.tsx}` and `lab/Textarea/{Textarea.tsx,index.ts,Textarea.test.tsx}`.
- Add the remaining DS `Field.test.tsx` description and error scenarios to `lab/Field/Field.test.tsx`.

**Interfaces:**
- `Input`: DS `InputProps` unchanged. It renders `<input {...field.attrs} {...props}>`, with `invalid = error ?? field?.invalid ?? false` and `disabled ?? field?.disabled ?? false` (R56), and `inputVariants` from `components/Input/classes`.
- `Textarea`: DS `TextareaProps` unchanged. It uses `components/Textarea/useAutoResize` and `classes`, with the same wrapper, glyph and `rows` rule (`inputs-ds.md` §2), and composes its ref with `mergeRefs`.
- `ref` is merged with `useFieldControl().ref`.
- [ ] **Step 1:** tests. Port every scenario of `components/Input/Input.test.tsx` and `components/Textarea/Textarea.test.tsx` (once each: the duplicated Textarea describes are ported one time, and the report says so), plus `useAutoResize` through the lab Textarea. Plus:
  - the DS Field.test description/error scenarios (lines 90, 104, 119 and 150) with the lab Input;
  - `explicit error={false} and disabled={false} win over the Field` (Review Focus 3);
  - `clicking the FieldLabel focuses the Input` (I4, Review Focus 5);
  - `no lab Field reference dangles` (every idref in a rendered Inputs story resolves);
  - `lookParity` for each Input and Textarea story state.
- [ ] **Step 2:** implement, run the DS gates, and commit `refactor(design-system): add the lab Input and Textarea, wired to the lab Field`.

### Task 5: Lab PasswordInput

**Files:** create `lab/PasswordInput/{PasswordInput.tsx,index.ts,PasswordInput.test.tsx}`.

**Interfaces:**
- DS `PasswordInputProps`. It renders DS `InputGroup` and `InputGroupAddon`, the lab `Input`, and the lab `Tooltip`, `TooltipTrigger` and `TooltipContent` around the toggle `button`, with the DS markup (`inputs-ds.md` §3). R63 applies.
- The toggle's `disabled` is `disabled ?? field?.disabled ?? false`.
- [ ] **Step 1:** port every `components/PasswordInput/PasswordInput.test.tsx` scenario. Plus:
  - `the toggle is not a Tab stop and a click keeps the input's value` (I3);
  - `the tooltip names the action` (hover → `Show password`, after a click → `Hide password`);
  - `lookParity` against DS for `Basic` and `Disabled`.
- [ ] **Step 2:** implement, run the DS gates, and commit `refactor(design-system): add the lab PasswordInput on the lab Tooltip`.

### Task 6: Wire Checkbox, CheckboxGroup, Switch and RadioGroup

**Files:**
- `packages/behaviors/src/primitives/checkbox/{checkboxPrimitive.ts,Checkbox.test.tsx}` (the `invalid` and `readOnly` options, R66);
- `lab/Checkbox/{Checkbox.tsx,CheckboxGroup.tsx,Checkbox.test.tsx,API.md}`;
- `lab/Switch/{Switch.tsx,Switch.test.tsx,API.md}`;
- `lab/RadioGroup/{RadioGroup.tsx,RadioGroup.test.tsx,API.md}`;
- `lab/Field/Field.test.tsx`.

**Interfaces:**
- Kernel `CheckboxOptions` gains `invalid?: boolean` and `readOnly?: boolean`, and `CheckboxState` gains both.
  - The `input` slot adds `aria-invalid` and `readOnly`.
  - The parts get `data-invalid` and `data-readonly`.
  - `toggle` returns early while `readOnly`. Task 1 W3 confirms it, and whether Zag writes `aria-readonly`.
- Lab `Checkbox` and `Switch`:
  - Outside a group, they merge `useFieldControl()` onto the hidden input and pass `disabled`, `required`, `invalid` and `readOnly` as `own ?? field`.
  - Inside a CheckboxGroup they read nothing from the Field (R66).
- Lab `CheckboxGroup` and `RadioGroup`: `disabled ?? fieldset.disabled`, `invalid ?? fieldset.invalid` (R58).
  - RadioGroup gets `aria-labelledby` = the legend id while it is mounted (W4).
- [ ] **Step 1:** tests.
  - The DS Field.test CheckboxGroup scenarios (lines 52-75): each checkbox's own hidden input id, a click checks only `eu1`, a single Checkbox labelled by `FieldLabel`.
  - The fieldset `aria-describedby` scenario (line 131) (Review Focus 4).
  - Kernel: `readOnly blocks press and Space, and keeps focus`; `invalid marks the input`.
  - Lab:
    - `clicking the FieldLabel toggles the Checkbox and the Switch`;
    - `a RadioGroup in a div Field takes nothing; in a fieldset-mode Field it takes disabled and invalid` (W4);
    - `Switch in a Field is described by FieldDescription`.
  - Every existing Checkbox, Switch and RadioGroup test stays green.
- [ ] **Step 2:** implement, run all gates, and commit:
  - `refactor(behaviors): add invalid and readOnly to the checkbox primitive`;
  - `refactor(design-system): wire lab Checkbox, Switch and RadioGroup to the lab Field`.

### Task 7: Wire Select, Slider and the search inputs

**Files:**
- `lab/Select/{Select.tsx,SelectSearchInput.tsx,Select.test.tsx,API.md}`;
- `lab/Slider/{Slider.tsx,SliderThumb.tsx,SliderInput.tsx,Slider.test.tsx,API.md}`;
- `packages/behaviors/src/primitives/select/selectPrimitive.ts`, but only if the trigger needs a describedby option (R65). Prefer the trigger part's own props.

**Interfaces:**
- Lab `Select` inside a Field:
  - the hidden select takes the control id and the describedby;
  - the trigger takes `aria-labelledby` (the label id, while mounted), `aria-describedby` and `aria-errormessage` (R65);
  - `disabled`, `invalid`, `required` and `readOnly` are `own ?? field`. The kernel select has no `readOnly`; record Task 1 W1's Ark behavior and, if Ark blocks opening, add `readOnly` to the kernel select options in this task;
  - the `id` prop is an override (R56/R57).
- `SelectSearchInput`: the lab `Input` under `FieldControlScope value={null}` (R64), with the same classes and test ids as today.
- Lab `Slider`:
  - `invalid = error || field?.invalid`; `disabled ?? field?.disabled`; `readOnly ?? field?.readOnly`;
  - the context carries `fieldLabelId` (single thumb only) and `ariaDescribedby`;
  - the thumb sets `aria-labelledby = fieldLabelId` and `aria-describedby = own ?? field` (`components/Slider/SliderThumb.tsx:39-72`).
- `SliderInput`: the lab `Input`, with an own `useId` default (R64).
- [ ] **Step 1:** tests.
  - Select:
    - `a Select in a Field is labelled by FieldLabel and described by FieldDescription`;
    - `a Select with no disabled prop inherits the Field's` (Review Focus 3);
    - `clicking the FieldLabel focuses the trigger`;
    - `the search input never takes the field's id`;
    - `checkPattern combobox in a Field gives 0 problems`.
    - The existing `WithFormField` test now uses the lab Field with no hand wiring.
  - Slider: replace `ignores a wrapping DS Field (Ark)` with `reads the lab Field: label, description, invalid, disabled`, plus `a range slider's thumbs are not labelled by the Field label`.
  - Every existing Select and Slider test stays green.
- [ ] **Step 2:** implement, run all gates, and commit `refactor(design-system): wire lab Select and Slider to the lab Field`.

### Task 8: Stories and the parity probe

**Files:**
- Create `lab/Field/Field.stories.tsx`, `lab/Input/Input.stories.tsx`, `lab/Textarea/Textarea.stories.tsx`, `lab/PasswordInput/PasswordInput.stories.tsx` and `lab/primitives/Field.stories.tsx`.
- Modify `lab/Select/Select.stories.tsx` (`WithFormField`) and the Slider, Checkbox and Switch stories that wire a Field by hand.
- Use `$SP/field-parity-6b.cjs` (not committed).

- [ ] **Step 1:** stories, each with the lab above and the DS story below, in the same state:
  - **Field:** `Inputs`, `Textareas`, `Fieldset` (lab Tooltip in the label), `Switches`, `Radios`, `Checkboxes`, `Selects`. These are 7 of the 9; `Basic` and `NumberInputs` are 6c.
  - **Input:** all 6. **Textarea:** all 8; `WithFooter` uses the lab DropdownMenu and Switch. **PasswordInput:** all 6; `WithRequirements` keeps the DS `PasswordComplexity`.
  - Every story starts closed. Use no wrappers and module-level collections and handlers.
  - The overviews name every R55–R66 difference and bug.
- [ ] **Step 2:** probe lab against DS on every pair, with Task 1's rows:
  - DOM attribute sets of the root, label, description, error and control (F1–F8);
  - input look and states (I1–I3);
  - the label click (I4);
  - each wired control (W1–W6);
  - keys, pointer, focus and the `PasswordInput` tooltip.

  Report a ✓/✗ table. Fix every ✗ that is not a named ruling.
- [ ] **Step 3:** run all gates and commit `docs(design-system): show the lab Field and text inputs beside DS`.

### Task 9: Docs

**Files:**
- `lab/Field/API.md`, `lab/Input/API.md`, `lab/Textarea/API.md`, `lab/PasswordInput/API.md` (new);
- `lab/{Select,Slider,Checkbox,Switch,RadioGroup}/API.md`;
- `lab/README.md`;
- `packages/behaviors/THIRD_PARTY_NOTICES.md` (check Task 2's lines).

- [ ] **Step 1:** in each new `API.md`, write:
  - the props and parts;
  - the two control modes (R54);
  - ids and references (R55);
  - precedence (R56);
  - inheritance (R58);
  - fieldset mode (R59);
  - a "DS / Ark bugs not copied" list;
  - a migration table from the DS import (the props are unchanged; `FieldAction` and `FieldIndicator` are now exported).
- [ ] **Step 2:** in the five control `API.md` files, replace every "not wired to the DS Field" / "pass them by hand" paragraph (`parked.md` §A1 lists the lines) with the Field section, and add the migration rows.
- [ ] **Step 3:** in `README.md`:
  - widget rows for Field, Input, Textarea and PasswordInput;
  - the probe counts from Task 8;
  - delete the "FieldLabel does not label …" lines (`parked.md` §A1);
  - the Deferred line keeps NumberInput, FileUpload and the content level (6c);
  - "Hand-written" rows: the `fieldVariants` copy, the FieldError/Indicator/Legend/Action redraws (target: an Ark-free `Field/classes.ts`). Replace the `SearchInput`-as-plain-input row (now the lab `Input`).
- [ ] **Step 4:** run the gates and `pnpm exec biome check`, then commit `docs(design-system): document the lab Field, text inputs and their wiring`.
