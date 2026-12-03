# Task 28 report: page inert, wobbling taps, own content names (B17)

Commit: 9cb7009f `refactor(behaviors): keep a host's inert, let wobbling taps through, name content by its own label` (base d1901f38).

## Built
- `packages/behaviors/src/behaviors/modal.ts` (header stays `220c1a0`, R285):
  - 0c63e51e: `watchInert` (MutationObserver on `inert`, `attributeOldValue`), `watches` map on the realm record `wds.modal@1` as upstream's optional `watches?` field via `??=`; `applyInert` skips an element already inert (`continue`), watches on first hold, and on last release keeps an `inert` the page wrote while held.
  - 7d2667b0: iOS touch guard tracks `start`/`stopped`/`tap` with `tapSlop = 8`; a `touchend` listener clicks a wobbling tap once (focuses an enclosing field, `click()` on HTML elements, synthetic `MouseEvent` on SVG), skipping `defaultPrevented` so nested guards click once.
- Tests:
  - `modal.test.ts`: upstream `scroll-lock-tap.test.ts` (5 cases) and `modal-page-inert.test.ts` (5 of 6, attribute-based; the `animateOut` case left out).
  - `Dialog.test.tsx`: `a modal keeps an inert the page writes while it is open` (brief's case).
  - `Menu.test.tsx`: upstream e23306f7 React case as `it.skip`, plus active DS-parity case `content with its own aria-label keeps its trigger's aria-labelledby, as DS (Zag menu 1.43.3)`.
- `THIRD_PARTY_NOTICES.md`: modal line gains `7d2667b0`, `0c63e51e`; Menu.test line notes e23306f7 not ported, kept as a skipped test (R288).
- `progress.md`: Task 28 rulings (and Task 27's uncommitted rows ride along).

## Evidence
- Red before the fix (modal.ts reverted, tests in place): 7 failed / 79 passed in modal.test.ts + Dialog.test.tsx; green after: 86 passed.
- `cd packages/behaviors && npx rstest run`: 161 files, 3096 passed, 6 skipped.
- behaviors typecheck clean; build ok; check:types: 189 .d.ts clean; compiler:audit: 0 bailouts.
- biome on changed files: clean (fixed one empty-block warning in the new test).
- `cd packages/design-system && npx rstest run src/lab`: 68 files, 2558 passed; DS typecheck clean.
- `git diff --stat d1901f38 HEAD -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
- Ruling: the watch map rides on `wds.modal@1` as an optional additive field (upstream shape) — why: additive like `Entry.listed` (Task 12), an older copy still shares counts, and a separate key would split the watch from the counts it guards — cost if wrong: move it to its own realm key.
- Ruling: 0c63e51e's presence.ts half and its `animateOut` case not ported — why: our presence writes no `inert` on exit — cost if wrong: none.
- Ruling (R288): ff7a63a8 / e23306f7 not ported for dialog, select, menu — why: Zag 1.43.3 dialog drops `aria-labelledby` only for its root-machine `aria-label` prop (DS passes none) and otherwise names by the rendered title; menu content always points at its trigger; select's list always at its trigger; Ark merges a content `aria-label` beside them. The lab dialog already names only by a bound title, so upstream's dialog change is a no-op there — cost if wrong: none; swap backlog row.
- Ruling: commit subject uses a comma instead of "and" — why: the brief's subject is 101 characters, over commitlint's 100 limit — cost if wrong: none.

## Concerns
- The wobbling-tap click is only exercised in jsdom; real iOS Safari behavior is upstream's claim, not verified here.
