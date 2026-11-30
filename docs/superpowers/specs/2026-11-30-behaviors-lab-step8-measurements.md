# Behaviors lab step 8: measurements (paging, server search and find in page)

Plan: `docs/superpowers/plans/2026-11-30-behaviors-lab-step8-paging-search-find.md`, Task 10. Measured
2026-11-30 at `ispashkov/feat-behaviors` `23beff48`.

## How the rows were taken

- **Lab**: `playwright-core` (Playwright 1.63.0, cached Chromium, headless) against the running
  Storybook at `http://localhost:6007` (listening process cwd: this worktree's
  `packages/design-system`). Stories under `behaviors-lab-components-`. Chromium 1000×800.
- Script: `$SP/paging-probe-8.cjs` (not committed, R97; `node paging-probe-8.cjs [K-select …]`), where
  `$SP` is this session's scratchpad. The phase trace behind the P rows is `$SP/p8-phase.cjs`.
- **UI SDK (oracle)**: not run, as in step 7 (R95: the clone has no `node_modules`). The oracle column
  cites the spec assertion the lab ✓ has to match.
- Page loads are counted by a `MutationObserver` that adds one each time a `[data-testid$="--loading-more"]`
  block appears. The counter is reset once page 0 has landed: Listbox and Tree draw the status rows for
  the `immediate` first load, while the Select's are in its closed popup.
- The row count is a mounted row's `aria-setsize` (the loaded rows, R113).
- Lab keys differ from the oracle where the lab's keymap differs. UI SDK's Combobox reaches the last row
  with ArrowUp from the input. The lab Select uses End in the list (R85), and Listbox and Tree use End.

## Probes

Final run: **15 / 15 ✓** (4 min 7 s; the three `L` rows page to the end, 200 pages of 400 ms for Select
and Listbox).

| Row | Story | Scenario | Lab result | UI SDK oracle | |
|---|---|---|---|---|---|
| K-select | `select--infinite-scroll` | Focus the trigger, ArrowDown opens, End | Rows 50 → 100; `Item 50` keeps `data-highlighted` after the page lands; 1 page load (700 ms after, so a second request would have shown) | test: `tests/specs/list.rows.spec.ts:235-249` | ✓ |
| K-listbox | `listbox--infinite-scroll` | Tab in, End | Rows 50 → 100; focus stays on `Item 50`; 1 page load | same | ✓ |
| K-tree | `tree--infinite-scroll` | Tab in, End | Rows 50 → 100; focus stays on `Folder 50`; 1 page load | same | ✓ |
| W-select | `select--infinite-scroll` | Open, pointer over the viewport, one 4 000 px wheel | `select--loading-more` shows, then rows 50 → 100; 1 page load | test: `list.rows.spec.ts:251-262` (the loading status shows, then 8 rows) | ✓ |
| W-listbox | `listbox--infinite-scroll` | One 4 000 px wheel over the list | `listbox--loading-more` shows, then 100 rows; 1 page load | same | ✓ |
| W-tree | `tree--infinite-scroll` | Same over the tree | `tree-view--loading-more` shows, then 100 rows; 1 page load | same | ✓ |
| L-select | `select--infinite-scroll` | End after each page until `hasMore` is false; then End, ArrowDown ×2 and a 4 000 px wheel | 10 000 rows after 199 page loads; **0** loads and no loading rows after the last page; `Item 10000` highlighted | test: `list.rows.spec.ts:264-282` | ✓ |
| L-listbox | `listbox--infinite-scroll` | Same | 10 000 rows, 199 loads, 0 after the last; focus on `Item 10000` | same | ✓ |
| L-tree | `tree--infinite-scroll` | Same | 1 000 folders, 19 loads, 0 after the last; focus on `Folder 1000` | same | ✓ |
| A1 | `select--async-search` | Open, focus the search field, type `Item 1`, wait 250 ms (past the 200 ms debounce, so `Item 1` is in flight), type `23` | `[role=listbox]` gets `aria-busy="true"`; then the first row is `Item 123` and every row contains it; no set starting `Item 1, Item 10` (the stale answer) renders, watched for 700 ms after it would have landed. Only 2 option sets ever render: the first page and the `Item 123` results | source: `core/src/foundation/lists/async-options.ts:95-107` (a new request aborts the one in flight; an aborted answer is dropped; spec §2) | ✓ |
| F-listbox | `listbox--find-in-page` (10 000 rows) | `page.evaluate`: dispatch a bubbling `beforematch` on the stand-in whose text is `Item 5000`; then a pointerdown on the list | `Item 5000` renders 3 px from the scroller's middle with `data-found`; the pointerdown clears `data-found` | test: `core/test/virtualizer-find.test.ts` (ported in Task 8: `beforematch` scrolls to centre and marks the row found; pointerdown ends found) | ✓ |
| F-tree | `tree--find-in-page` (10 100 rows) | Same for row 5000 (index 4999: `Folder 50` is index 4949, so `File 50.50`) | `File 50.50` renders 0 px from the middle with `data-found`; the pointerdown clears it | same | ✓ |
| F-bar | — | The browser's own find bar (Ctrl/Cmd+F) | **Not probeable**: headless Chromium has no find bar, and CDP has no find-in-page command that fires `beforematch`. The probe dispatches `beforematch` itself (F-listbox, F-tree); the browser's own match and highlight stay checked by hand only | — | — |
| P-select | `select--infinite-scroll` | Open; 20 wheels of 2 000 px over the viewport, 120 ms apart, while pages land; per wheel, `wheel` (capture) → its forward scroll → rAF → a task after that frame | median 16.5 ms, max 28.5 ms (14 timed wheels; 6 hit the end and scrolled nothing); 7 page loads, 350 rows. Earlier runs: median 14.1–16.5, max 39.7–46.0 | — (step 7 P1, `select--virtualized`: median 16.4–23.5, max 25.8–39.8) | ✓ |
| P-listbox | `listbox--infinite-scroll` | Same over the Listbox | median 14.4 ms, max 21.1 ms; earlier runs median 13.5–14.9, max 20.0–31.0 | — (step 7 P2: median 14.7–22.6, max 28.1–42.8) | ✓ |
| P-tree | `tree--infinite-scroll` | Same over the Tree | median 14.4 ms, max 38.6 ms; earlier runs median 13.5–16.3, max 19.5–22.0 | — (no step-7 row) | ✓ |

### What the probes found

- **The perf measure needed a fix, not the lab.** The first P runs read a max of 121–137 ms on every
  third wheel. A phase trace (`p8-phase.cjs`) showed no long task. A wheel at the very end of the
  loaded rows scrolls nothing, so its start time paired with the next scroll event, which came when
  the page landed about 130 ms later. The measure now pairs a wheel only with a forward scroll, and
  it counts the wheels at the end apart. The CPU profile over 20 wheels holds about 430 ms of work in
  3.2 s, mostly React dev rendering (`jsxDEV`) and the rows' `measure`.
- **J (open, ✗, not fixed): the list jumps back as a page lands.** On every page landing, all three
  lists scroll back by the status rows' height: 99 px on Select and Listbox, 98 px on Tree (`clampsPx`
  in the P rows; trace: `scrollTop` 1447 of 1447 → 1348 of 2998). The rows on screen move down three
  rows at once.
  - Cause: the sizer's height comes from the virtualizer's `size()`. It catches up with the new
    `count` one render later, after `VirtualRows`' `virtualizer.refresh()` layout effect notifies.
  - In the commit that lands the page, the status rows unmount but the sizer is still at its old
    height. The rows' `measure` refs (`record` reads `offsetHeight`) and `refresh()`'s `read()`
    (`scrollTop`) then force a layout. The scroller is now 99 px shorter, so it clamps.
  - The step-7 `retryWhenGrown` covers only `scrollToIndex` targets, not the user's own scroll.
  - The fix belongs to the step-7 window: lab `virtual.tsx`, kernel `virtualizer.ts` `refresh` and
    `measure`. Options:
    - put the new count into the sizer's height in the same render;
    - skip the forced reads until the store re-render;
    - keep the pre-commit offset and restore it once the content has grown.
  - None is a one-liner. Each changes the measured step-7 path, so this task records it and leaves
    the fix to a follow-up.
  - It is not a plan scenario: W passes, because the loading rows show and then more rows land.
- K and W first counted 2 loads on Listbox and Tree. The extra one was the `immediate` page 0, which
  draws the status rows in a list that has no closed state. The counter now starts after page 0;
  no code change.
- F first left `data-found` after a pointerdown at the page corner. `found` ends on the scroller's
  own pointerdown or keydown (`virtualizer.ts` `done`, as UI SDK `virtualizer.ts:383`), so the probe
  now presses inside the list; no code change.
- Review Focus 1–5 (nested Select panels, the highlight on page append, retry after an error, server
  results with nested items, layer order with status rows) are pinned by the Task 3–9 unit tests
  named in `synthesis.md` §6. Of these, only Focus 2 has a browser row here (K-select).

## What follows

- J: a follow-up in the step-7 window (above). Until then, a list scrolled to its very end shifts
  by the status rows' height on each page landing.
- E2E and screenshot baselines for these rows stay out of the repo (R97). `synthesis.md` §6 item 10
  lists them for CI.
