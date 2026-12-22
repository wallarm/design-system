# Behaviors Lab, step 6: finish Select, then Field and inputs

Parent specs: `2026-11-15-behaviors-kernel-design.md` (§6.5 content level), `2026-11-26-behaviors-lab-step5-select-design.md` and steps 1–4. Their layout, story, gate, API, license, oracle-probe and no-Ark rules carry over unchanged.

Recon (session scratchpad, not in the repo): `step6-recon/{field-ds,inputs-ds,cascade-rest,parked,uisdk}.md`. Plans copy what they need.

## 1. Intent

The user: "Field тоже надо делать. Ленивая подгрузка должна быть из коробки. В общем допиливай что не сделал", then "смотри на ui sdk".

Two parts, in this order (depth first, as before):

- **6a — finish Select.** Everything step 5 deferred that FilterCascade has: lazy levels owned by the engine, the parent option row, `searchIn: 'top'`, `searchThreshold`, group labels in levels, sections with checkbox items, composable rows and levels, plus the parked step-5 gaps. After 6a, every FilterCascade behavior except its pill trigger (which moves with FilterCascade itself) runs on the engine. Search threshold: 8 for a nested collection, as FC; flat Select keeps none, as DS Select.
- **6b — Field and inputs.** A lab `Field` / `FieldSet` family on a kernel `field` primitive; lab `Input`, `Textarea`, `PasswordInput`, `NumberInput`, `FileUpload` on kernel primitives; every lab control (Select, Checkbox, CheckboxGroup, RadioGroup, Switch, Slider, search input, `SliderInput`) wired into the lab Field instead of plain props. Then the content level (kernel spec §6.5), whose only sensible test needs lab inputs.

UI SDK (`vercel-labs/ui` at `220c1a0`) is the source to port from: `components/field/*`, `foundation/forms/*`, `input`, `password-input`, `number-input`, `file-input`, `foundation/number/*`, and the tree's `loadChildren` model (decided by the user).

## 2. Goals, non-goals, anti-goals

### Goals — 6a

- **Lazy levels, out of the box.** The consumer gives only `loadChildren(item, path) => Promise<Item[]>` and a lazy marker (`hasChildren`, as FilterCascade). The engine owns load state per branch (`ready | loading | error`), dedupe, cache, retry, the loading and error rows, `aria-busy`, announcements, and loading the picked path so the trigger can name every segment. The load model is a kernel helper (port of UI SDK tree `loadChildren`: `signal`, cache, retry after failure), used by the `select` primitive.
- **FilterCascade features on Select:** parent option row (`parentLabel`, per-branch key so R27 holds), `searchIn: 'all' | 'top'`, `searchThreshold` (default 8, as FC), group labels inside levels, sections under the levels (`SelectSection`, `SelectCheckboxItem` as `FilterCascadeSection` / `FilterCascadeCheckboxItem`), composable rows: an exported `SelectLevelItem` taking consumer attributes, a row render function, a custom empty part.
- **Parked step-5 gaps** (`parked.md` A4, A5, B1–B8): rows take consumer attributes; controlled value re-seeds an untouched Apply draft; header/footer keep the parent test-id scope; `dir` recomputed per open (select and menu); Zag `dismissable` warning noise in lookParity; hidden-select hidden at render; drop the reset `defaultPrevented` check; `checkCascade` levels are `[role=group][aria-level]`; no redundant draft write; `multiple` toggled while mounted resyncs the hidden options.
- **Probe** lab against FilterCascade `ScopeFilter`, `Picked`, `ParentPicked`, `LoadError`, `Disabled`; port `FilterCascade.test.tsx` scenarios for these features.

### Goals — 6b

- **Kernel `field` primitive**, ported from UI SDK (DOM-driven: the field finds its control) but producing **Ark's DOM**, since the DS oracle is Ark: control `aria-describedby` = mounted description id, `aria-errormessage` = mounted error id when invalid, `aria-invalid`, native `required/disabled/readOnly`, `data-invalid/required/readonly=""`; Ark's id scheme (`field::<id>`, `::label`, `::helper-text`, `::error-text`); fieldset `aria-labelledby` / `aria-describedby` / native `disabled`, and the same inheritance Ark has (a Field inherits `disabled`; CheckboxGroup/RadioGroup inherit `disabled` and `invalid`).
- **Lab Field family:** all 12 DS parts (`Field`, `FieldAction`, `FieldContent`, `FieldDescription`, `FieldError`, `FieldGroup`, `FieldIndicator`, `FieldLabel`, `FieldLegend`, `FieldSeparator`, `FieldSet`, `FieldTitle`), the `checkbox-group` fieldset switch, the testId cascade, all 9 stories and 9 unit scenarios.
- **Lab inputs:** `Input`, `Textarea`, `PasswordInput` (on the lab Tooltip), `InputGroup` reused as is; `NumberInput` (Zag number-input behavior: keys, 300/50 ms hold repeat, wheel, clamp on blur, `Intl` format/parse, cursor restore) on a kernel `numberInput` primitive ported from UI SDK; `FileUpload` (pick, drop, validation, hidden input, lab OverflowTooltip) on a kernel `fileInput` primitive. Every DS story and unit scenario of each.
- **Wire lab controls** to the lab Field; the hand-wired `id/invalid/required` props stay as overrides with Ark's precedence.
- **Content level** (kernel spec §6.5): a level holding arbitrary content (`role=dialog`, focus moves in, Escape/ArrowLeft back, an opaque custom value as the last path element, committed by the content). Story: a custom-range level with two lab Inputs.

### Non-goals

- **Virtualization** — neither DS Select nor FilterCascade has it; no oracle and no consumer need.
- **Moving DS `FilterCascade` onto the engine** and moving DS consumers — later (user's option A); 6a makes it a thin shell.
- **Lazy children in the tree primitive** — DS Tree/TreeView has none.
- DateInput, TimeInput, InputOTP, SegmentedControl field wiring — they ignore the Field in DS too.

### Anti-goals

- Ark or Zag reachable from lab or `behaviors` code (the no-Ark gate). No new runtime dependency (number parsing ports UI SDK's `Intl` code, not `@internationalized/number`).
- Two lazy models: Select levels and any later lazy consumer share the kernel helper.

## 3. Constraints

All of steps 1–5: ported-file header and `THIRD_PARTY_NOTICES.md` entry; measure the oracle with Playwright on :6007 before matching and commit the measurements (`docs/superpowers/specs/2026-11-27-behaviors-lab-step6-measurements.md`); do not copy a clear oracle bug, name it in the story overview, `API.md` and the report; no figma URLs; never run the repo's e2e suites.

## 4. Approaches (decided)

- **Port UI SDK, match Ark's DOM** (user: "смотри на ui sdk"; parity rule). UI SDK supplies the mechanics; where its output differs from Ark's (id scheme, `aria-errormessage` vs describedby) the Ark output wins and the ruling is recorded.
- **Lazy load model from UI SDK tree, trigger points from FilterCascade.** Load on first highlight and on the picked path, as FC; cache, `signal`, retry from UI SDK. Rejected: a consumer-owned load state (the user wants it out of the box).
- **6a before 6b**, each with its own plan, final review and report.

## 5. Left to the builder

File split; the shape of the lazy marker beyond `hasChildren`; what ArrowRight/Enter do on a loading branch and where the highlight goes when children arrive (measure FC, else UI SDK tree); whether `signal` aborts on close; whether `leaf` value mode resolves an unloaded value's path by loading or needs `path` mode (measure FC's picked-path load); DS quirks found in recon (`field-ds.md` §5, `inputs-ds.md` gaps) — copy look-affecting ones 1:1, name bugs.
