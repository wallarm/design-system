# Task 14 report: per-primitive agent fixes, lists and groups (A16, part 1)

Commit: d3195779 `refactor(behaviors): port the agent fixes for lists and groups`.

## What was built

- `packages/behaviors/src/agent/agent.ts`
  - Toggle and checkbox groups (0e2ca5b3, efc9b6b6). A non-deselectable single toggle group can't be emptied: `… keeps one toggle pressed. Choose another instead.` An agent can't release a disabled pressed toggle or checked checkbox. A secret group answers the same whatever it holds: `… has a disabled item, so its value can't be replaced. Change its items one at a time.`, and this is re-checked after `allow`.
  - Checkbox-group items (362a853e, 9827083a). `fromData` takes each item's `element`, leaves an item out unless `onPage(el)` (shown, not inert, not off-limits), and names it with `nameOf`.
  - Tree labels (abed07b3, a14cbce3). `ofItems` lets a closed list's other sets, like the tree's `setExpanded` and `setChecked`, take labels and refuse unknown names. A name the set already holds stays (`kept`). Only data can refuse a name. `setExpanded` refuses a leaf: `takes items with children, and "readme" has none.`
  - Expand and collapse (1c5bbbfa), on our accordion's `open`/`close`. A list argument is refused: `takes one item, not a list.` An open or close with nowhere to go fails as `changed nothing`.
  - Marks on options (b6db62a2, 87f4ecea). `listItems(…, chosen)` opens a closed select when a chosen item has data but no element, so its marks can be read. It waits `data ? 4 : 60` frames and keeps waiting while the item is unseen.
  - Unreachable items (3c7c0df0, 71c1a4d6). `reachable` and `isItem` keep unreachable items out of `renderedItems`. `disabledItems` reads every part keyed like an item, hidden ones included.
  - Snapshot labels (357fa1ce). The snapshot names an item on the page by its data's label.
- `packages/behaviors/src/agent/registry.ts` (3bf9eef4): `remember` keeps the last label while every part is `[hidden]`. A new, nameless entry that is hidden claims no ref until it shows.
- `primitives/checkbox/checkboxPrimitive.ts`: the checkbox group gets `api.internal = { items, agentSet, setAll, register }`. Its agent key is `{ actions: { setValue, setAll }, closed: true, items }`. Before a change, `agentSet` calls each changed checkbox's own `onCheckedChange`, which can cancel the change (78a66e3a on our analog). `setAll` follows upstream: disabled checkboxes keep their state.
- `react/parts/checkbox/Checkbox.tsx`: inside a group, `Root` joins the group through a merged ref callback, passing its value and its own callback. `ref` is destructured so React Compiler compiles it without a bailout.
- `primitives/tree/treePrimitive.ts`: `internal.isBranch`. `primitives/toggleGroup/toggleGroupPrimitive.ts`: the agent's `setValue` keeps each value once (926c640e).
- `packages/design-system/src/lab/API_CONVENTIONS.md` §17: `setAll` added to the verb list (R298).
- `THIRD_PARTY_NOTICES.md`: the agent.ts and registry lines list the new shas. `agentGroups.test.tsx` has a new line marked `(at 64223f12)`.

## Tests

- New `src/agent/agentGroups.test.tsx` (68 tests) ports agent-toggle-group-disabled, agent-secret-groups, agent-toggle-own-callback, toggle-group-controller-values (agent half), agent-checkbox-group-items, checkbox-group-set-all, agent-tree-item-names, agent-expand-nowhere, agent-one-item-label, agent-hidden-items, agent-hidden-name and agent-toggle-value (first case).
- `agentLists.test.tsx`: 3 new tests (357fa1ce, b6db62a2, 87f4ecea). `agentKeys.test.tsx`: SAMPLES `checkboxGroup.setAll: [true]`. `agentLookOpen.test.tsx`: one expectation changed (see rulings).
- Red before the fix: with only the source changes reverted, 49 of the 67 tests in `agentGroups.test.tsx` failed, and 4 failed in agentLists/agentLookOpen. The 18 that passed are guards: the one-item labels, hidden name, toggle value, already-there accordion cases, and others.
- Gates, all green:
  - behaviors `npx rstest run`: 158 files, 3013 tests.
  - `typecheck`, `build`, `check:types` (189 .d.ts clean), `compiler:audit` (no bailouts).
  - biome on the changed files.
  - DS `npx rstest run src/lab`: 68 files, 2558 tests. DS `typecheck` OK.
  - `git diff 32c4199b -- packages/design-system/src/components packages/design-system/src/theme` is empty.

## Rulings

See the Task 14 section of progress.md:
- R287 comments on our own files, and no ported headers.
- `setAll` is internal and reports `item-press`; it uses upstream semantics.
- 78a66e3a is on the checkbox group.
- A checkbox item's agent element is its input.
- A single toggle group's empty value is `null`.
- b6db62a2 opens our select even when its agent key gives items. The Task 8 look-open test now expects `[true, false]`.
- 1c5bbbfa maps onto the accordion's `open`/`close`.
- 3bf9eef4's test passes before its fix.
- 8f985e90 is not ported, because we have no keyed `label` slot.
- 47aac04c and 074ac1c4 are not ported (D12).
- Upstream's `a checkbox the page gives a value keeps it` is left to Task 15 with cdc84c2c.

## Concerns

- The agentLookOpen case `a closed select's items are read without opening it` (ported in Task 8) now expects a single open and close when act chooses an option. `query` still doesn't open the select. Someone should confirm that this one look, which doesn't move focus, is acceptable UX for the lab select.
- 3bf9eef4 is not pinned by a red test in jsdom, so its guard is untested.
- Running each checkbox's own callback (78a66e3a) only happens on the agent path (the adapter). A programmatic group change still bypasses item callbacks, as it does in DS.
