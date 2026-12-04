# Task 12 report: Combobox at scale (L2-03)

Commit: f98b9b0b `refactor(behaviors): let combobox search a tree and a virtualized list`

## Built
- `packages/behaviors/src/collections/pathItems.ts` (ours, layer 1): `pathItems(nodes, { branches?, separator? })` per R340 — own label, keywords `[path joined by separator ?? PATH_SEPARATOR, ...ancestor labels]`, `disabled` inherited from any disabled ancestor, lazy branches without children and `content` nodes left out. Exported `@experimental` from the root entry (`src/index.ts`).
- `packages/behaviors/src/primitives/combobox/comboboxKeyboard.ts`: Home/End (no Ctrl/Meta/Alt) move the highlight to the first/last item while the list is open; closed, the caret keeps them. `Ours:` comment at the spot.
- Item `index` slot prop: already present on combobox (`comboboxPrimitive.ts` slotProps `index: 'number'`, through `registerItem` into `ItemMeta.index`, `positionAttrs`) and autocomplete (`autocompleteCore.ts`). No change needed; the brief's "Modify comboboxPrimitive.ts" step was a no-op.
- `packages/behaviors/src/react/parts/combobox/Combobox.test.tsx`: `virtualized` describe — `End reaches an unmounted last item and names it only once it mounts` (10 000 data items, a 20-row window in React state, onHighlight records value/index; End → v9999 / 9999; no aria-activedescendant while unmounted; moving the window to end at the recorded index → aria-activedescendant equals the row's id) and `PageDown from the first item highlights the tenth after it` (v0 → v10).
- `packages/behaviors/src/collections/pathItems.test.ts`: the 5 brief cases.
- `packages/design-system/src/lab/primitives/Combobox.stories.tsx`: `Virtualized` (useVirtualizer, 10 000 items, rows pass `index`, onHighlight → scrollToIndex) and `Levels` (pathItems over a small rules tree, fuzzy filter, path shown from keywords[0]).

## TDD evidence
- Before the keyboard change, the End test failed (`expected 'v0' to be 'v9999'`); PageDown already passed. pathItems test failed (module missing) before implementation.
- After: combobox parts + pathItems 18 passed.

## Gates
- behaviors `npx rstest run`: 197 files, 3706 passed, 21 skipped.
- behaviors typecheck clean; build + check:types (230 .d.ts clean); compiler:audit 0 bailouts; docs:check (llms.txt 29168 bytes, 163 pages).
- DS `npx rstest run src/lab`: 70 files, 2606 passed; DS typecheck clean.
- biome on the 6 changed files clean.
- `git diff --stat 275553cd -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
- Ruling: Home/End in an open combobox input highlight the first/last item — DS (Zag `INPUT.HOME/END` → highlightFirst/LastItem while open) parity and Review Focus 2 asks for End; upstream leaves them to the caret — cost if wrong: one `edge` expression in comboboxKeyboard.ts.
- Ruling: the Virtualized story filters its data itself (on `input-change` only) and passes `filter={false}` — our List has no render-function children exposing visible items (upstream's example uses one), and `useComboboxState` must be called inside Root, which would need a wrapper component that stories forbid — cost if wrong: the story's filter lines.
- Ruling: `pathItems` gives a root node keywords `[its own label]` (path of one), uniform with deeper nodes — cost if wrong: none beyond a duplicate keyword.

## Concerns
- Storybook :6007 was down, so the two new stories were not checked in a browser (typecheck and biome only). A headless check should run before the phase closes.
- Autocomplete has no Home/End change (no DS autocomplete to match); its virtualization flow is not separately pinned.
- `pathItems` exported from root; no guide/skill mention added (docs:check passes on TSDoc).

## Fix round 1

Finding 1 (Shift+Home/End hijacked while open): fixed.
- `packages/behaviors/src/primitives/combobox/comboboxKeyboard.ts`: the `edge` guard now also requires `!event.shiftKey`, so Shift+Home/End fall through to the caret (text selection), matching Zag's early return on `shiftKey`. Comment updated.
- `packages/behaviors/src/react/parts/combobox/Combobox.test.tsx` (virtualized block): `press` now dispatches a cancelable event and returns it; new tests:
  - Home and End reach the first and last item while open (both defaultPrevented);
  - Shift+Home / Shift+End while open keep the highlight (no new onHighlight call, still `v10`) and are not defaultPrevented;
  - Home / End on a closed list are not defaultPrevented, highlight nothing and keep `aria-expanded="false"`.
- Verified the Shift tests fail with the guard removed (2 failed), pass with it.

Gates: behaviors `npx rstest run` 197 files / 3711 passed; typecheck clean; build + check:types clean (230 .d.ts); compiler:audit 0 bailouts; docs:check ok (llms.txt 29168 bytes); biome clean on changed files; DS `npx rstest run src/lab` 70 files / 2606 passed; DS typecheck clean.
