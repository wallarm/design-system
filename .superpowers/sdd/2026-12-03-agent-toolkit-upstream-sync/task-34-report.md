# Task 34 report: B19 probes, field and checkbox

Commit: 7e587a32 (refactor(behaviors): port the field and checkbox fixes from UI SDK 64223f12)

## Probe results
| sha | result |
|---|---|
| 79d05d19 | fail → ported: `bindFoundControl`'s tree observer also watches `role` (`attributeFilter: ['role']`; upstream's `data-slot` is left out because our `controlSelector` reads none) |
| f57c90a8 | n/a, no probe: our field has no focused state, and neither does Ark's |
| 81943edd | fail → it.skip (R288: Ark gives every helper text one `helperTextId`) |
| e154eadf | split. First-shown-error case: failed, then fixed (our `mounted` bug, see below). Own-ids case: it.skip (R288: Ark gives every error one `errorTextId`) |
| c81d2023 | fail → it.skip (R288: Ark's `useCheckboxGroup` keeps press order, `value.concat(val)`) |
| 091efbe7 | pass: a checkbox unmounted in the same render that changes the group's value throws nothing, and the group and the agent read ['olives'] |

## Files
- packages/behaviors/src/primitives/field/fieldPrimitive.ts: `mounted` now counts mounted parts per store and key; the tree observer gains `attributeFilter: ['role']`. The file keeps its `220c1a0` header (R285).
- packages/behaviors/src/react/parts/field/Field.test.tsx: describe 'UI SDK 64223f12 field fixes' (2 active, 2 skipped)
- packages/behaviors/src/react/parts/checkbox/Checkbox.test.tsx: describe 'UI SDK 64223f12 checkbox fixes' (1 active, 1 skipped)
- packages/behaviors/THIRD_PARTY_NOTICES.md: the fieldPrimitive line gains `79d05d19`, plus a new probe-cases line (at `64223f12`)
- .superpowers/.../progress.md: probe results and rulings

## Gates
- behaviors `npx rstest run`: 161 files, 3124 passed, 16 skipped
- behaviors typecheck, build, and check:types (189 .d.ts clean): green
- behaviors compiler:audit: 0 bailouts
- biome on the changed files: clean (after `--write` sorted one import)
- DS `npx rstest run src/lab`: 68 files, 2558 passed. DS typecheck exited with 0.
- `git diff` of `packages/design-system/src/components` and `src/theme`: empty
- TDD: the 79d05d19 and first-error probes failed before the source change and pass after it. Each skipped probe was run active first and failed.

## Rulings
- Ruling: 81943edd and the e154eadf own-ids half are not ported. Why: Ark 5.39.2 `use-field.js` uses one helper-text id and one error-text id for each field. Cost if wrong: duplicate ids when a lab field renders two descriptions or errors (swap backlog).
- Ruling (R288a): the e154eadf probe exposed a bug of ours. `mounted` was a boolean, so when the first of two errors, descriptions or field-set parts unmounted, the control lost its reference while the second part still showed. Fixed by counting. Why: Ark checks `getElementById` again on each subtree change, so a DS control keeps the reference. This is not upstream's code. Cost if wrong: revert the counter.
- Ruling (R288a): 79d05d19 is ported. Why: a DS Field labels its Ark controls through context, whenever they mount. Cost if wrong: drop the attributeFilter.
- Ruling: f57c90a8 gets no probe. Why: there is no focused state, neither in ours nor in Ark's. Cost if wrong: none.
- Ruling (R288): c81d2023 is not ported. Why: Ark keeps press order. Cost if wrong: an out-of-order value reads out of order (swap backlog).
- Ruling: the 79d05d19 probe asserts the label's `for` instead of focus after a label click. Why: jsdom moves no focus on a label click. Cost if wrong: a weaker guard than upstream's Playwright spec.

## Concerns
- checkboxPrimitive has its own boolean `mounted` for label and description. Two Descriptions in one checkbox would hit the same reference-drop. This is outside B19, and rare.
