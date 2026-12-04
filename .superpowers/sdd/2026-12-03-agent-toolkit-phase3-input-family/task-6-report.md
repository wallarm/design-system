# Task 6 report: Select on per-level listbox engines, and the one-engine gate (L1-18)

## Built
- `packages/behaviors/src/primitives/select/selectPrimitive.ts`: one `createListboxEngine` per level (R335), keyed by `props().level ?? null`, created on first use (`engineOf`), dropped once its mounted items reach 0. R334 config (no-op store `set`, `highlighted[depth]` view, virtual focus, inactive, no keep-in-view, no container/onHighlight), `skipDisabled`, `typeaheadTimeout: 350` (R349), `noFiltering`. In data mode (R82) the engine's `items` is the level's rows mapped to `ListData` with tree-derived `disabled` (`nodeDisabled`), cached per rows array/tree/`multiple`. Items register with their level's engine from `registerItem` (meta: `valueText ?? node label`, `isDisabled || (page mode && !isConnected)`). `order(level)` now reads the engine's enabled entries; the open list's typeahead is `levelListbox(level).search(char, own)?.key`, Space checks `listbox.typing()`, close resets every engine's typing. Loop/clamp, R85 page keys, R104 load-more, cascade side keys and no-typeahead, `scrollToItem`, `highlight` stay Select's. `SelectInternals.levelListbox(level)` added. Header now `64223f12` plus a line on the engine.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: selectPrimitive line names the engine and "(at `64223f12`)".
- `packages/behaviors/src/react/parts/select/Select.test.tsx`: `select on the listbox engine` — `each open level moves through its own engine`, `an unmounting highlighted item calls no onHighlightChange and moves no focus`.
- `packages/behaviors/src/collections/oneEngine.test.ts`: `listbox, select, menu and command take their lists from the listbox engine`.

## Evidence
- Red first: `npx rstest run src/react/parts/select src/collections/oneEngine.test.ts` → 2 failed (`levelListbox is not a function`; select missing the engine import); the R334 guard passed already (as intended: a guard).
- Green: same run 164 passed / 2 skipped; behaviors full 3561 passed / 20 skipped (190 files); `typecheck` clean; `build` + `check:types` 214 .d.ts clean; `compiler:audit` 0 bailouts; `docs:check` llms.txt 27194 bytes; biome clean on changed files.
- DS: `src/lab/Select src/lab/FilterInput` 217 passed (4 files); `src/lab` 2606 passed (70 files); DS typecheck clean; `git diff --stat a10d47c4 -- packages/design-system/src/components packages/design-system/src/theme` empty. No lab test edited.

## Rulings
See the ledger's Task 6 section (header flip; closed-trigger typeahead stays Select's own; data-mode labels are tree labels, not valueText; typeahead from a disabled highlight counts from where it sits; data-mode `null` engine rows follow `levelOf(null)`).

## Concerns
- The engine's DEV `warnIfShared` now runs per level, so two mounted options with the same value in one level (or a search result and a top-level row sharing a value) log WDS-B007; before, Select silently overwrote. No test hit it.
- `enabled()` (global document order) still backs the open subscriber's first list and `recover`; both read all levels at once, which no single level engine models. Joins the "R334 pipeline merge" backlog row.
- Typeahead refreshes labels with `labelOf` per key before each search: O(n) per keypress, same as before.

## Fix round 1

1. Select per-level engine dropped mid-search (selectPrimitive.ts registerItem cleanup). Fixed.
   - An engine now survives a mounted count of 0 while the select is open; the cleanup deletes it only when the select is closed. The close branch (which already loops `engines` for `resetTyping`) also drops every engine with no mounted items, so engines whose rows unmount after the close go in the cleanup and those already empty go at close.
   - Pinned test in `packages/behaviors/src/react/parts/select/Select.test.tsx`: "typeahead keeps its search while the window swaps out every row" (WindowFixture, `Item 5` -> item-5, rerender rows 500..509, settle, `0` -> item-50). Failed before the fix (stayed item-5), passes after.
   - Gates: behaviors rstest 190 files / 3562 passed; behaviors tsc clean; biome clean on the touched files; behaviors build ok; DS `rstest run src/lab` 70 files / 2606 passed.
   - Note: a level that closes while the select stays open keeps its (empty) engine until the select closes; bounded by the levels visited in one open.
