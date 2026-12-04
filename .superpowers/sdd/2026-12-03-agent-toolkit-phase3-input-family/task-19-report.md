# Task 19 report: trigger menu levels and select (L2-05 port)

## Built
- `packages/behaviors/src/primitives/triggerMenu/triggerMenuLevels.ts`: port of `components/trigger-menu/trigger-menu-levels.ts` at 64223f12 (`createTriggerLevels`, `argumentOf`, `TriggerLevel`, `TriggerLevels`), plus the upstream types from `trigger-menu.ts` the two modules need, string values only (R333): `TriggerAfter`, `TriggerMenuDataItem`, `TriggerMenuData` (our nested ListData shape, R350), `TriggerItemsLoader`, `TriggerArgument`, `TriggerDefinition`, `TriggerMenuOpenChangeReason`, `TriggerMenuQueryChangeReason`, `TriggerMenuSelectDetails`, `TriggerMenuItemProps`, and a minimal `TriggerMenuOptions` (`triggers`, `onSelect`).
- `packages/behaviors/src/primitives/triggerMenu/triggerMenuSelect.ts`: port of `trigger-menu-select.ts` (`createTriggerSelect`: `choose`, `accept`, `write`, `isWriting`). Seams: `toListItem` from `collections/listboxEngine`, `createDetails`/`changeSource` from `kernel/source`, local `isPromise`.
- `packages/behaviors/src/primitives/triggerMenu/triggerMenuLevels.test.ts` (ours, 4 tests, in-memory editor) with the brief's titles.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: one line (at `64223f12`).
- Control flow, names and comments kept; deviations are `Ours:` comments (string values; `!` for noUncheckedIndexedAccess on `rules()[level.rule]`, `triggers[level.rule]`, `arguments[i]`). Internal only: nothing added to an entry, llms.txt unchanged (29 929).

## Evidence
- Red: new test file failed (modules missing). Green: 4/4.
- behaviors `npx rstest run`: 205 files, 3834 passed / 21 skipped.
- behaviors typecheck clean; build + check:types (242 .d.ts clean); compiler:audit 0 bailouts; docs:check OK (llms.txt 29 929, 169 pages); biome clean on changed files (formatted with --write).
- DS `npx rstest run src/lab`: 71 files, 2607 passed; DS typecheck clean. DS components/theme diff empty.

## Rulings
- Ruling: `TriggerMenuOptions` here holds only `triggers` and `onSelect` — why: those are all select reads; Task 20 declares the full options when it moves the types — cost if wrong: Task 20 widens one type.
- Ruling: the test `select inserts the item's text through the editor and waits for waitUntil before closing` keeps the brief's title but pins upstream's behaviour: the `waitUntil` promise goes to `waiting` and to the editor as the token's `pending`, and the menu closes at once ("the menu closes either way", upstream onSelect docs) — why: port, don't rewrite — cost if wrong: a close deferred until the promise settles would be a deviation to add in Task 20.
- Ruling: the moved types carry plain TSDoc without `@experimental` — why: they are internal until Task 20 makes them public, and Task 20 adds the tags — cost if wrong: none (docs:check covers only entries).

## Concerns
- llms.txt 29 929 / 30 000 still; Task 20 needs a trim before making trigger types public.
