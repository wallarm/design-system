# Behaviors lab step 7: measurements (virtualization as in UI SDK)

Plan: `docs/superpowers/plans/2026-11-30-behaviors-lab-step7-virtualization.md`, Task 1. Measured 2026-11-30.

## How the rows were taken

- **UI SDK (U rows)**: vercel-labs/ui at `220c1a0`, cloned to `$SP/uisdk`. The clone has no `node_modules`
  (`ls $SP/uisdk/node_modules`: "No such file or directory"). The playground script is
  `apps/playground/package.json` `dev`: `vite --port ${PLAYGROUND_PORT:-5300} --strictPort`, and the
  workspace is `packageManager: pnpm@10.34.5`. Per R95 it was not installed, so **every U row is
  labelled `source` (file:line) or `test` (spec:line), not run**. Paths are relative to the clone;
  `core/` means `packages/core/`.
  - Upgrade path (needs the user's go-ahead): `pnpm install --ignore-scripts && pnpm playground` in the
    clone, then point Task 11's oracle half at `:5300/combobox-virtual` and `/command-virtual`.
- **Lab and DS (L rows)**: `playwright-core` (Playwright 1.63.0, cached Chromium) against the running
  Storybook at `http://localhost:6007` (listening process cwd: this worktree's
  `packages/design-system`). Script: `$SP/virt-probe-7.cjs` (not committed). Viewport width 1000.

## UI SDK

| Row | Value | Kind | Where |
|---|---|---|---|
| U1.1 | `count 1000, estimate 20, overscan 2`, scroller 100 px: `size()` = 20000; items `[0..6]` (5 in view + 2). After `scrollTop = 1000` + scroll event: first 48, last 56, `items()[2]` = `{ index: 50, start: 1000, size: 20 }` | test | `core/test/rebuilt-blocks.test.ts:105-124` |
| U1.2 | `count 100, estimate 20`: `items()` keeps identity while nothing changes; after `scrollTop = 400` the subscriber is called and `items()` is a new array | test | `:126-138` |
| U1.3 | 4 keyed rows (`a b c d`), estimate 20, scroller 200; `measure(1, row)` with a 50 px rect: starts `[0, 20, 70, 90]`, `size()` 110. Keys reversed + `refresh()`: `b` is `{ index: 2, size: 50 }` | test | `:140-161` |
| U1.4 | `count 1000, estimate 20, overscan 0, keep: [500]`, scroller 100: items contain 500. `scrollToIndex(900)` → `scrollTop` = `900*20 + 20 - 100` (17920); `scrollToIndex(10, { align: 'start' })` → 200 | test | `:163-177` |
| U1.5 | `scrollMargin 40`, scroller 100, content `size() + 40`: `scrollToIndex(10, start)` → 200; `(20, center)` → `40 + 400 + 10 - 70` (380); `(30, end)` → `40 + 600 + 20 - 100` (560) | test | `:179-194` |
| U1.6 | `count 30, estimate 20, onEnd: count += 30, endThreshold 5`, scroller 100: `scrollTop = 400` + scroll, a microtask → `onEnd` once; a second scroll event + microtask → still once | test | `:196-215` |
| U1.f | The test scroller: `clientHeight` = height, `clientWidth` 300, `scrollHeight = max(height, content())`, `scrollTop` setter clamps to `[0, content - height]`, `scrollTo({ top })` sets it | test | `:80-101` |
| U2.1 | `combobox-virtual` and `command-virtual` fixtures: `longItems()` (10 000), `row = 32`, `height = 240`, window from `visibleRows(scrollTop, height, visible.length, row)` (overscan 4), `onHighlight` / `onValueChange` sets `el.scrollTop = scrollForRow(index, el.scrollTop, height, row)`; rows `top: (start + offset) * row, height: row` in a `height: visible.length * row` relative spacer | source | `apps/playground/src/fixtures/combobox-virtual/react.tsx:11-15,30,41,48-72`; `command-virtual/react.tsx:12-13,29,52-69` |
| U2.2 | `longItems(count = 10_000)` → `{ value: 'item-N', label: 'Item N' }`, N from 1 | source | `tests/fixtures/select.ts:116-121` |
| U2.3 | `visibleRows(scrollTop, height, count, row, overscan = 4)`: `start = max(0, floor(scrollTop/row) - overscan)`, `end = min(count, ceil((scrollTop+height)/row) + overscan)` | source | `tests/fixtures/select.ts:131-141` |
| U2.4 | `scrollForRow(index, scrollTop, height, row)`: `top = index*row`; `top < scrollTop` → `top`; `top + row > scrollTop + height` → `top + row - height`; else `scrollTop` | source | `tests/fixtures/select.ts:144-158` |
| U3.1 | Select `activeDescendant`: undefined unless open, focus not in the list, a highlight exists **and** `listbox.element(highlighted)?.isConnected`; else `optionId(id, highlighted)` | source | `core/src/components/select/select-api.ts:601-610` |
| U3.2 | Combobox `activeDescendant`: the same rule | source | `core/src/components/combobox/combobox-api.ts:969-978` (brief cites 965-976) |
| U3.3 | Mount batching: `onRegister` queues one microtask per batch (`mountsQueued`), which does `store.set({ mounts: mounts + 1 })`, so aria-activedescendant updates once the rows have rendered. Select has the same hook | source | `combobox-api.ts:347-358`; `select-api.ts:239` |
| U4.1 | `positionAttrs(index, listbox)`: no `index` → `{}`; else `aria-posinset = index + 1`, `aria-setsize = listbox.entries().length` | source | `core/src/foundation/lists/listbox-parts.ts:166-175` |
| U4.2 | The set size is the filtered count: after `fill('9999')` the first option has `aria-setsize="1"`; unfiltered after open it is `"10000"` | test | `tests/specs/combobox.virtual.spec.ts:46-49`, `:20` |
| U5.1 | Lists: `PAGE = 10`; `PageDown` → `+10`, `PageUp` → `-10` | source | `core/src/foundation/lists/listbox-keyboard.ts:7-8,24-29` |
| U5.2 | Open Select: `selectStep` maps `PageUp` (and `Home` outside the search field) to `'first'`, `PageDown` (and `End` outside the field) to `'last'` | source | `core/src/components/select/select-keyboard.ts:274-285` |
| U5.3 | Tree: `moveTarget` handles only ArrowDown, ArrowUp, Home, End; no Page keys anywhere in `components/tree/` | source | `core/src/components/tree/tree-api.ts:286-303` |
| U6 | `left(key, el)`: returns early (keeps the highlight) when the key is re-registered, **still in the data (`dataEntry(key)`)**, or not highlighted; otherwise clears the highlight and, with real focus lost, focuses the container (`preventScroll`) | source | `core/src/foundation/lists/listbox-engine.ts:759-775` |
| U7.1 | `focusWhenMounted(key, el)`: with real focus, the highlighted key, an active list and the element not yet focused, a **microtask** then `reveal(el, true)` if still highlighted and connected | source | `listbox-engine.ts:690-705` |
| U7.2 | Tree: a key past the rendered rows `preventDefault`s, `roving.focus(target)`, reports `onHighlight(target, { index: visibleKeys().indexOf(target), event })`; focus lands once the row renders | source, test | `tree-api.ts:836-846`; `core/test/tree.test.ts:758-759` |
| U8.1 | `highlight(key, { focus, event })` writes the store **first** (`store.set({ highlighted: key })`, :592), then computes the index over `entries()` and calls `config.onHighlight(key, index, event)` (:596) for **every** reason, `key === null` included (index -1), then `onLastReached`, then reveals the element only if connected | source | `listbox-engine.ts:588-614` |
| U8.2 | A pointer move does call it: Select item `pointermove` → `internal.hover(key, event)` → `listbox.highlight(key, { event })` (not for touch, closed, disabled, or already highlighted and focused). Same in autocomplete-core and select-all | source | `select-parts.ts:468`; `select-api.ts:581-595`; `autocomplete-core.ts:430` |
| U8.3 | Select maps it to `onHighlight(value \| null, { index, event })`; select-all → `null` | source | `select-api.ts:225-232`; details type `listbox-engine.ts:236-241` |
| U8.4 | Consequence for the consumer: the fixtures' `scrollForRow` returns the current `scrollTop` for a row in view, so a pointer highlight never scrolls; the Select example guards `index >= 0` | source | `tests/fixtures/select.ts:144-158`; `examples/components/select/react/virtualized.tsx:60-70` |
| U9.1 | Command: after `fill('Item 9999')` the first option is `Item 9999` and has `data-highlighted` | test | `tests/specs/command.virtual.spec.ts:39-48` |
| U9.2 | Select search: `setQuery` (open) highlights `listbox.firstEnabled() ?? null` with `{ focus: false, event }` when it differs | source | `select-api.ts:369-384` |
| U10.1 | Trigger-menu: its listbox is `createFilteredListbox({ focus: 'virtual', …, scrollRoot: () => popup.element() ?? element('content') })`; `highlight()` reveals a mounted item with `revealInList` up to `scrollRoot` (keepInView default on). No virtualization hooks (no `onHighlight`, item `index` or `positionAttrs`) | source | `core/src/components/trigger-menu/trigger-menu-api.ts:188-203`; `listbox-engine.ts:153-175,579-586` |
| U10.2 | Menu engine: `highlight(key, { focus, scroll = false })` focuses with `preventScroll` and calls `scrollIntoView({ block: 'nearest' })` when `scroll`; keyboard moves pass `scroll: true` (Home/End, arrows, typeahead) | source | `core/src/components/menu/menu-api.ts:618-643,1083,1085,1111,1175,1222` |

## Lab and DS

| Row | Story | Value |
|---|---|---|
| L1.1 | `select--with-search`, lab `SelectOption` | height 32, pitch **33** (gap 1); 60 across a group label |
| L1.2 | `select--nested`, lab level row | height 32, pitch **33** |
| L1.3 | `listbox--basic`, `ListboxItem` | height 32, pitch **33** |
| L1.4 | `tree--basic`, lab `TreeItem` row (`tree-view-row`) | height 28, pitch **28** (gap 0; a branch's `treeitem` box includes its group) |
| L2 | `select--with-search` at 1000×360, open, Tab into the list, End | viewport `clientHeight` 83, `scrollHeight` 469; **`scrollTop` 386** = max; `MongoDB` (last) highlighted and fully in view |
| L3 | same state | root and thumb `data-overflow-y` present; `--thumb-height` **20px** (the `MIN_THUMB` floor), `--thumb-y` 160px. Before End: same flags, 20px, 0px |
| L4.1 | DS `actions-dropdownmenu--basic` (Zag) at 1000×300 | viewport `clientHeight` 106, `scrollHeight` 420; 10 or 12 ArrowDown (to `Log out`, the last) and End: **`scrollTop` stays 0**, the item at y 568–601 is out of the 181–287 viewport. **Zag does not reveal** |
| L4.2 | lab `dropdownmenu--basic`, same keys | `clientHeight` 140, `scrollHeight` 420; **`scrollTop` stays 0** (item at 534–567, viewport 147–287) |
| L5.1 | DS `inputs-select--basic` and lab `select--basic`: open, ArrowDown ×2, PageDown, PageUp, PageDown | both: `React`, `Vue`, then **`Vue` after every Page key** (no move) |
| L5.2 | DS `inputs-select--with-search` and lab `select--with-search`, same keys (focus in the search field) | both: `React`, `Vue`, `Vue`, `Vue`, `Vue` |
| L6 | lab `select--with-search`, click → next rAF, options in the DOM, 7 runs | 20.8, 19.3, 18.8, 16.6, 17.6, 19.1, 17.3 ms; **median 18.8 ms** (non-virtual baseline for Task 11) |

## What follows

- R91 `estimate` defaults: Select (flat and level rows) **33**, Listbox **33**, Tree **28**.
- L4: DS DropdownMenu (Zag) does not scroll the highlight into view; UI SDK's menu engine does (U10.2).
  Per R98 the kernel reveal ships anyway, and the step names it as a difference from DS.
- L5: neither DS nor the lab moves on PageUp/PageDown in an open Select; UI SDK goes to the ends
  (U5.2) and lists move ±10 (U5.1). Any Page-key change is a decision for the tasks that touch keys,
  not a parity requirement against DS.

## Probes

Plan Task 11, run 2026-11-30 against `:6007` (lab stories, ids under `behaviors-lab-components-`).
Script: `$SP/virt-parity-7.cjs` (not committed, R97; `node virt-parity-7.cjs [S1 …]`). Chromium
1000×800 (D1: 1000×300). The UI SDK half is not run (R95, as Task 1 found): its oracle column cites the
spec assertion the lab ✓ has to match. Final run: **14 / 14 ✓**.

| Row | Story | Scenario | Lab result | UI SDK oracle | |
|---|---|---|---|---|---|
| S1 | `select--virtualized-search` | Focus the trigger, ArrowDown opens | 14 options; the first has `aria-setsize="10000"` | test: `combobox.virtual.spec.ts:20-21` (setsize 10000, fewer than 30) | ✓ |
| S2 | same | ArrowDown opens on Item 1, then 49 ArrowDown | `Item 50` has `data-highlighted`, `aria-posinset="50"`; the content's `aria-activedescendant` = its id (`…-item-item-50`) | test: `combobox.virtual.spec.ts:33-38` (the idref sits on the input there; on the content `listbox` in the lab, as the brief states) | ✓ |
| S3 | same | Open, `fill('9999')` in the search field | `Item 9999` visible, the only option, `aria-setsize="1"` | test: `combobox.virtual.spec.ts:43-49` | ✓ |
| S4 | same | Open, `fill('Item 9999')` | The first option is `Item 9999` and has `data-highlighted` (lab order is the collection's, R86) | test: `command.virtual.spec.ts:43-46` | ✓ |
| T1 | `tree--virtualized` | Tab in (Folder 1), End | `document.activeElement` is `Folder 100`, the last row | lab-only (flat Tree: R87) | ✓ |
| T2 | same | Every mounted row at the top and after End | `aria-level` / `aria-posinset` / `aria-setsize` = 1 / N / 100 for folders, 2 / N / 100 for files (16 rows each time) | lab-only | ✓ |
| B1 | `listbox--virtualized` | Tab in, Ctrl/Cmd+A | `selected-count` reads `10000 selected` | lab-only | ✓ |
| B2 | same (a button injected before and after) | Tab in, ArrowDown ×2, Space (selects Item 3, so it is the stop: APG, Task 8), wheel 5 000 px, Tab out, wheel 5 000 px, Shift+Tab | Focus stays on `Item 3` through the wheel (`scrollTop` 5000); Tab leaves to the next button; Shift+Tab lands on `Item 3` (`tabIndex` 0), still rendered (Review Focus 2, R89) | lab-only | ✓ |
| N1 | `select--virtualized-nested` | ArrowDown ×3, ArrowRight (Group 4's level), set the first panel's `scrollTop` to 20, then 20 000; ArrowLeft | The second panel stays at its opening place (140 px = opener 149 − inset 9) through both scrolls; `Group 4` stays rendered with `aria-expanded`; ArrowLeft names `Group 4` by the idref (Review Focus 4). SelectLevels aligns after a render, not on scroll, as DS `FilterCascadeContent.tsx:62` does | lab-only | ✓ |
| R1 | `select--virtualized` | Open, typeahead `Item 5000`, Enter; ArrowDown reopens | `Item 5000` is highlighted, fully inside the viewport, and the content's `aria-activedescendant` names it (Review Focus 1) | lab-only | ✓ |
| H1 | `select--virtualized` | Open | Thumb has `data-overflow-y`; `--thumb-height` 20px (< 50, R94) | lab-only | ✓ |
| P1 | `select--virtualized` | Open; 20 wheels of 2 000 px over the viewport, 120 ms apart; per wheel: `wheel` (capture) → its scroll event → rAF → a task after that frame | Before the fix (4 runs): median 30.8–32.7 ms, max 37.8–**53.0** ms. After: median 16.4–23.5 ms, max 25.8–39.8 ms (5 runs) | — (L6 open baseline: 18.8 ms median) | ✓ |
| P2 | `listbox--virtualized` | The same over the Listbox | Before the fix (4 runs): median 27.8–31.8 ms, max 40.8–**56.7** ms. After: median 14.7–22.6 ms, max 28.1–42.8 ms (5 runs). A plain 330 000 px scroller on the same page: max under 2 ms | — | ✓ |
| D1 | `dropdownmenu--basic` at 1000×300 (the L4 scenario) | Open, ArrowDown past the last item; Home, End | `scrollTop` 280 (max, was 0 in L4.2); `Log out` highlighted and fully in view both times (R98) | source: `core/src/components/menu/menu-api.ts:618-643` (U10.2) | ✓ |

### What the probes changed

- **P1 / P2 were ✗** (max over 50 ms). A CPU profile of 20 wheels in `listbox--virtualized` put
  234 ms of 2.8 s in `virtualizer.measure → record → update → compute → layout`: every row that mounted
  at its estimate stored its size and rebuilt the O(count) `starts` array (UI SDK's `record` does the
  same, comparing `sizes` only). The rovingFocus resort (R88) did not show in the profile. Fix:
  `record` returns when the measured size equals `sizeOf(index)` (measured or estimated), commit
  `refactor(behaviors): skip the layout rebuild for a row measured at its estimated size`. After it, the
  profile is React dev-mode rendering (`jsxDEV`, ~50–70 ms per 20 wheels); `layout` is gone from it.
  Rows of mixed heights (`listbox--virtualized-measured`) still rebuild once per new size (the
  Fenwick `ponytail:`).
- **B2** first read `Item 1` on Shift+Tab: with nothing selected, the lab Listbox stop is the first
  row (APG, `remember: false`; Task 8 ruling), not the last focused one. The probe now selects the row
  it focuses so the stop is the scrolled-away row; no code change.
- **N1** first moved the pointer over the panel to wheel it, and the hover moved the opener to Group 5.
  It now sets `scrollTop`.
- **Final review, far jump** (`select--virtualized-nested` at 1200×800, open, search `Item 99`, focus
  the listbox, End): `Item 9999` was highlighted 238 px below the 374 px panel (`scrollTop` 3580 of a
  4200 px list), since `scrollToIndex` scrolled once by the 33 px estimate and the 49 px search rows
  then measured. The virtualizer now scrolls to its last `scrollToIndex` target again as rows up to it
  measure, and the next frame after a scroll the not-yet-grown box clamped, until a scroll that isn't
  its own. After it: `scrollTop` 3820, `Item 9999` inside the panel (bottom 794 of 796) at 100, 500 and
  1500 ms; a wheel afterwards scrolls freely (3820 → 2400).
