# Task 8 report: Looking at a closed list takes no focus (A9)

Commit: 31945e41 `refactor(behaviors): keep focus in place when the agent looks at a closed list` (plus this report's docs commit).

## Built
- `packages/behaviors/src/behaviors/looking.ts` (new, 64223f12 header): upstream `looking` set as the realm record `Symbol.for('wds.agent.looking@1')`, `withoutFocus(elements, run)`, plus `isLooking(el)`.
- `packages/behaviors/src/agent/agent.ts` `listItems` (9a7bdc08 + 3c6a6825): opens only when `state.open === false`; reuses what a look in the same step showed (`looked` map, cleared at each step's start); stops waiting after 4 frames on a list that didn't open; the look runs inside `withoutFocus`, still via the `setOpen` adapter under `asAgent` (R279).
- `packages/behaviors/src/agent/agentLookOpen.test.tsx` (new): 9 tests — upstream `agent-look-open` (3 9a7bdc08 cases, `moves no focus`, `leaves focus on the page`), web `agent-open-list` (2 cases, select only), ours `looking at a closed select inside an open modal dialog moves no focus and writes no inert` (replaces the `, modal` variant, R292) and ours `a look marks the list's elements as looked at only while it's open`.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: agent.ts line + `9a7bdc08, 3c6a6825`; new `(at \`64223f12\`)` line for looking.ts and the test.
- No change to select/menu/popover primitives, overlay.ts, focusTrap.ts, modal.ts, $L, DS components.

## Test evidence
- Red before the fix: `a component without an open state isn't opened to look` (opens = [true,false,true,false]) and `a list that stays closed isn't waited on, and is asked once` (4246 ms). The focus/inert tests (incl. Review Focus 5 modal dialog) were already green — R265 keeps an agent-opened select quiet.
- After: agentLookOpen 9/9; behaviors full suite 153 files / 2810 tests passed; behaviors typecheck, build + check:types (188 .d.ts clean), compiler:audit 0 bailouts; biome clean on changed files; DS `rstest run src/lab` 68 files / 2558 tests passed; DS typecheck exit 0; `git diff --stat` on DS components/theme empty.

## Rulings
- Ruling: upstream's popup-layer `quiet` is not ported and no primitive reads `isLooking` — why: brief adds it only if a ported test fails there, and none does (R265 + `keepsFocus` already quiet an agent's open/close); the set is still written so another copy can read it — cost if wrong: add `|| isLooking(trigger)` at the `keepsFocus` call sites.
- Ruling: added test pinning the realm record during a look — why: focus tests pass without `withoutFocus`, so nothing else pins it — cost if wrong: none.
- Ruling: the test-local picker declares explicit `setValue`/`setOpen` adapters (D1); the open-list port uses data items for the closed select since ours renders no items while closed — cost if wrong: none.
- Ruling: agent.ts keeps its 220c1a0 header (R285).

## Concerns
- `state.open === false` means a component exposing `setOpen` with no `open` key is never opened to look (upstream behavior); none of our primitives is shaped so.
- `withoutFocus` is observable only through `isLooking`; if a future primitive opens with a non-agent source during a look, it would still need the `quiet` hook.
