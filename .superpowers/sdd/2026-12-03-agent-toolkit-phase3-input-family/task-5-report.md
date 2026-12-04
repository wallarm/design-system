# Task 5 report: Menu on the engine (L1-18)

## Built
`packages/behaviors/src/primitives/menu/menuPrimitive.ts`: the hand-rolled `enabled()` list, its index math and the local `createTypeahead(350)` are gone. Each menu instance (root and every submenu) creates one listbox engine with the R334 config (store view of `highlighted`, no-op `set`, `focus: 'virtual'`, `active: () => false`, `keepInView: () => false`, no `container`/`onHighlight`), `skipDisabled: true`, `typeaheadTimeout: 350` (R349), `loop: options().loop ?? false`, `noFiltering`.
- `registerItem` (used by the item, checkbox-item, radio-item slots and by `bindTriggerItem`) registers with the engine: `{ value: key, label: props().valueText, disabled: props().disabled || (shown() && !rendered(el)) }`, where `shown()` is "the content is rendered" — B6 / f52f0494's hidden/inert skip moved into the meta with the "popup not showing yet" exception; `blocked` unused.
- `keydown`: ArrowDown/ArrowUp/Home/End → `listbox.stepKey(1 | -1 | 'first' | 'last')`, typeahead → `listbox.search(char, highlighted)?.key`, Space-continues-search → `listbox.typing()`, close → `listbox.resetTyping()`; a keyboard open's first/last → `listbox.stepKey(pending)`.
- The menu's `highlight(value, reason)` stays the only writer (reasons, `onHighlightChange` cancel, controlled highlight, `scrollToItem` reveal).
- `MenuInternals` gains `listbox: Listbox` (`@internal`); `MenuApi`/`MenuOptions` unchanged.
- Header flipped to `64223f12`; NOTICES line updated.

## Files
- packages/behaviors/src/primitives/menu/menuPrimitive.ts
- packages/behaviors/src/react/parts/menu/Menu.test.tsx (+4 tests in `menu on the listbox engine`)
- packages/behaviors/THIRD_PARTY_NOTICES.md
- .superpowers/sdd/2026-12-03-agent-toolkit-phase3-input-family/progress.md

## Tests
- Red first: `the highlight targets come from the shared engine` failed on HEAD (`expected undefined to be defined`, no `listbox`). The other three (`a hidden item is skipped by arrows and typeahead`, `a second key after 400 ms starts a new search`, `an unmounting highlighted item calls no onHighlightChange and moves no focus`) passed on HEAD too — they are parity pins that must stay green through the move.
- `npx rstest run src/react/parts/menu`: 96 passed / 3 skipped.
- Behaviors full: 189 files, 3556 passed / 20 skipped.
- typecheck, build + check:types (214 .d.ts clean), compiler:audit (0 bailouts), docs:check (llms.txt 27194 bytes), biome on changed files: green.
- DS after rebuild: `npx rstest run src/lab` 70 files, 2606 passed (incl. DropdownMenu, no lab test edited); DS typecheck exit 0.
- `git diff 5d19725d -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
- Ruling: menuPrimitive's header flips to 64223f12 and its NOTICES line to "(at `64223f12`)" with f52f0494 named as included — it now runs on the 64223f12 engine, as command did in Task 3 — cost if wrong: one header and NOTICES wording edit.
- Ruling: from a highlighted item that is disabled or hidden (only reachable via a controlled/default highlightedValue), arrows and typeahead count from where it sits (upstream engine semantics); before, the menu acted as if nothing was highlighted — port, don't rewrite — cost if wrong: one arrow press lands one item different in that edge case.
- Ruling: an item's typeahead label is the engine's cached liveLabel, not its text read on every key — upstream semantics — cost if wrong: an item whose text/valueText changes while open without a remount is matched by its old text until the list changes.

## Concerns
- The test helper `Keep` writes the api into a test-local object from a `useEffect` (not during render).
- Label staleness above is the one behavior difference a reviewer may want pinned or fixed (e.g. bump the engine's label version on `partPropsChanged`).

## Fix round 1

- Finding 1 (menu typeahead matched cached labels): fixed. `menuPrimitive.ts` keydown now calls
  `listbox.labelOf(key)` for every registered item (items and submenu triggers) right before
  `listbox.search`; `liveLabel` bumps `labelsVersion` on change, invalidating the composed cache.
  Chose the pre-search refresh over the item slot's `update` so submenu trigger items are covered
  too; cost is O(n) per typeahead key, the same as before the engine move. The earlier ruling
  ("upstream semantics") is withdrawn: DS parity wins.
- Tests: two Menu.test.tsx cases (text changed while open; valueText changed while open), both
  fail without the fix and pass with it.
- Gates: behaviors rstest 3558 passed; typecheck, build + check:types, compiler:audit (0 bailouts),
  docs:check, biome clean; DS `rstest run src/lab` 2606 passed; DS typecheck clean.
