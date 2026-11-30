# Behaviors Lab step 7 (virtualization as in UI SDK): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** windowed lists as in UI SDK. The plan adds:
- a kernel `createVirtualizer` / `useVirtualizer` ported from UI SDK;
- data-driven engines in the `select`, `listbox` and `tree` primitives;
- UI SDK's composition API on the lab Select, Listbox and Tree;
- a turnkey `virtual` prop on top of that API;
- a highlight reveal in the lab DropdownMenu.

**Architecture:**
- **Two layers that never import each other** (UI SDK's design):
  - `behaviors/virtualizer.ts` is a framework-free windowing calculator (UI SDK `foundation/lists/virtualizer.ts` without `findable`). `react/useVirtualizer.ts` holds it over `useSyncExternalStore`.
  - The primitives know nothing about it. Each one gains the same contract:
    - an order from data;
    - `onHighlight(key, { index, event })`;
    - an item `index` that sets `aria-posinset` / `aria-setsize`;
    - pending moves to unmounted keys, which the row's `bind` completes;
    - "unmount is not removal".
- **The lab adds a thin turnkey layer** (`virtual`) over that public composition. Nothing the prop does is unavailable to a hand-written window.

**Tech stack:** as step 6c. TypeScript, React 19 with React Compiler, Rstest + jsdom, Storybook on `:6007`, and `playwright-core` (`node_modules/.pnpm/playwright-core@1.63.0`) for the probes.

**Spec (binding):** `docs/superpowers/specs/2026-11-30-behaviors-lab-step7-virtualization-design.md`.

**Recon** (read the one your task names). It is in `$SP/virt-recon/`:
- `synthesis.md` first. Its §3.3 table (#1–#21) lists every DOM assumption to change, by file:line. Its §5 is the test strategy.
- `uisdk-virtualizer.md`: the virtualizer API, the math, the tests and the engine mechanics.
- `uisdk-wiring.md`: per-component props and the examples.
- `kernel-fit.md`: the primitives' seams.
- `lab-fit.md`: the lab scrollers and the DS conventions.

The line numbers in `synthesis.md` §3.3 are against commit `70d54dc4`. Re-find a line by its quoted code if it has moved.

**Ledger:** `.superpowers/sdd/2026-11-30-behaviors-lab-step7-virtualization/progress.md`. Record each Task 1 row that changes a ruling below.

## Rulings made while planning (spec §8 left them to the builder)

A ruling that names a Task 1 row is a default. If Task 1 measures something else, the measured value wins and the ledger records the change.

- **R82. Data mode is opt-in per list, so no non-virtual list changes order.**
  - **Select:** the open list walks data order while any mounted item carries `index`. Otherwise it keeps today's DOM order (`enabled()`).
    - Open-list typeahead labels come from `nodes()` in both modes (#3).
    - `isDisabled` also reads `node.disabled`, for unmounted keys.
  - **Listbox:** data mode is on while `items` is given.
  - **Tree:** `items` switches on flat mode (R87).
- **R83. `onHighlight(value, details: ListHighlightDetails)`.** The name and type are UI SDK's: `{ index: number; event?: Event }`.
  - When it fires:
    - after a non-pointer highlight lands in the store;
    - after a controlled `highlightedValue` changes (from a store subscription, with no event).
  - When it does not fire:
    - on a pointer move;
    - on a move that `onHighlightChange` canceled.
  - `index` is the key's place in its list's visible order: the flat list or the search results, the level, or the visible tree rows. It is `-1` when the key is not in that order, and also for `null`.
  - Listbox and flat Tree fire it on every non-pointer focus move, pending moves included.
- **R84. The idref is withheld until the row is mounted.** This is UI SDK `select-api.ts:601-610` and `combobox-api.ts:965-976`, and Task 1 row U3 confirms it.
  - The content's `aria-activedescendant` is set only while the highlighted key's element `isConnected`.
  - An `@internal mounts: number` state field triggers the re-render. It is bumped once per microtask, and only when the registered or unregistered key is the highlighted one. So a non-virtual list re-renders no more than today.
- **R85. Page keys.**
  - **Open Select:** PageUp / PageDown go to the first / last row of the current list, in both modes (UI SDK `select-keyboard.ts:274-285`). In the search field, Home and End stay the caret's.
  - **Listbox:** ±10 (UI SDK `listbox-keyboard.ts` `PAGE = 10`), through a new opt-in rovingFocus option `page`. Tabs, Toolbar and RadioGroup stay unchanged.
  - **Flat Tree:** no page keys, as UI SDK's tree has none (`tree-api.ts:292-301`).
  - If row L5 shows that DS Select does nothing on PageDown, `lab/Select/API.md` names the difference.
- **R86. The kernel runs the nested search.**
  - `SelectOptions.search?: () => { query: string; match?: (label: string, node: PathNode) => boolean } | undefined`.
  - The kernel runs `pathSearch(tree(), query, { branches: true, match })` and exposes `results()`.
  - `SelectLevels` reads `results()` and drops its own `pathSearch` call. The kernel then knows the result order: the data order of a search list, what `recover` checks (R88), and the source of `index`.
- **R87. The flat Tree mode uses UI SDK's keymap. The nested mode keeps DS TreeView's.**
  - Flat mode has one tab stop: `createRovingFocus` with data `items` plus `createTreeNavigation`. Its keys are Up / Down / Home / End, Right / Left, `*` and typeahead over `visibleTreeRows(items, expanded)`.
  - Collapsed children unmount. There is no `group` slot, and no `reshape`.
  - The check cascade runs over `createTreeCollection(treeDataNodes(items))`.
  - The flat Tree has no DS oracle. Its overview says so.
- **R88. rovingFocus data mode, and "unmount is not removal".**
  - With `items`:
    - `ordered()` is not sorted;
    - `register` and `unregister` do not recompute;
    - the stop is computed from data only when the data array, `preferred` or `remembered` change.
  - `focus(key)` on an unmounted key stores it as pending and calls `reveal`. That key's `register` then focuses it in a microtask (UI SDK `focusWhenMounted`, E:690-705).
  - Focus recovery (`recoverFocus`) and Select's `recover` run only when the key has left the data. A key that only scrolled out stays highlighted or focused (UI SDK `left()`, E:759-775).
- **R89. What stays mounted.**
  - The turnkey window passes `keep` with:
    - the highlighted index (Select);
    - the **stop** index (Listbox, flat Tree), so Tab into the list always finds a row;
    - in nested levels, each panel's opener index, so `SelectLevels`' panel alignment and ArrowLeft still find it.
- **R90. `useVirtualizer` returns values, not getters: `{ items, size, virtualizer }`.**
  - React Compiler memoizes calls on a stable instance (`virtual.items()` in render would go stale). So `items` and `size` come from two `useSyncExternalStore` reads.
  - The owner calls `virtualizer.refresh()` in a `useLayoutEffect` keyed on the visible array. The turnkey layer does this.
  - `connect` returns its cleanup, so a React 19 ref callback `ref={virtualizer.connect}` works as is.
- **R91. The turnkey prop: `virtual?: boolean | { estimate?: number; overscan?: number }`.**
  - `estimate` defaults to the row pitch measured in row L1. `overscan` defaults to 4 (UI SDK).
  - **Select** puts it in context:
    - A flat `SelectContent` with no children renders the visible items as default rows (`SelectOption` + text, description and indicator, the `WithSearch` row).
    - `SelectLevels` without a `children` render function windows each panel and the search list.
    - Given children or a `children` render function, it gives a dev warning and renders non-virtual.
  - **Listbox and Tree** need `items`. Without them they give a dev warning and render non-virtual (spec §5).
  - In all three:
    - Groups and separators are not windowed: rows are flat. `API.md` names this.
    - The Listbox and Tree root becomes the scroller (`relative overflow-y-auto`). The consumer sets a max height by `className`.
- **R92. The composition API.**
  - It covers flat Select (search included), Listbox and flat Tree, under UI SDK names.
  - Nested levels are windowed only by the turnkey prop, because each panel is `SelectLevels`' own scroller. There is no public per-panel ref (YAGNI; add a `panelRef` when a consumer needs one).
- **R93. Geometry styles.**
  - Rows sit at `position: absolute` with `style={{ top: start }}`, inside a `relative` sizer with `style={{ height: size }}`.
  - Use the React `style` prop, only in the turnkey render and in stories. `lab/README.md` states this once.
  - The list's `gap-1` becomes part of the pitch: `estimate` = row + gap, measured in row L1.
- **R94. The scroll area.**
  - `DropdownMenuScrollArea` gains `viewportRef?: Ref<HTMLDivElement>`, merged with its own ref.
  - The lab `SelectContent` gains `viewportRef` and `contentClassName`, merged after `flex flex-col gap-1`. A virtual window passes `contentClassName='h-auto min-h-full'`, so the thumb's ResizeObserver sees the tall sizer (the `ScrollArea.stories.tsx:103-120` trap).
- **R95. The UI SDK oracle comes from its source and tests.**
  - `$SP/uisdk` has no `node_modules`. The playground (`apps/playground`, `vite --port 5300`) is a pnpm 10.34.5 workspace across five frameworks.
  - It is not installed here, because that means network access plus the clone's lifecycle scripts. Every UI SDK row is labelled `source` with file:line, or `test` with spec:line.
  - Upgrade path (needs the user's go-ahead): run `pnpm install --ignore-scripts && pnpm playground` in the clone, then point Task 11's oracle half at `:5300/combobox-virtual` and `/command-virtual`.
- **R96. The DS unit gate is `src/lab src/patternBaseline.test.tsx`.** `packages/design-system/src/testing` does not exist. The lab's test helpers live in `src/lab/testing`, which `src/lab` covers.
- **R97. Probes, not committed e2e.** Lab steps 1–6 committed no `*.e2e.ts` (the lab has none). Task 11 is a scratch `playwright-core` script against `:6007`.
- **R98. The DropdownMenu reveal.**
  - The kernel `menu` primitive scrolls the highlighted item into view on every non-pointer highlight while open.
  - It uses `scrollToItem`, moved unchanged from `selectPrimitive.ts:278-292` into an internal `behaviors/scrollToItem.ts`, which both primitives import.
  - Row L4 records whether DS DropdownMenu (Zag) does this. If it does not, the reveal ships anyway (spec §3) and is named.
- **R99. `@tanstack/react-virtual` is forbidden in both packages.**
  - It is added to `FORBIDDEN` in `packages/behaviors/scripts/checkPublicTypes.ts`.
  - It is also added to the lab reach gate (`lab/testing/arkReach.ts`, used by `noArk.test.ts`), with one gate test.

## Global Constraints

- **Branch:** `ispashkov/feat-behaviors`. Never push.
- **Commits:**
  - Use type `refactor|test|docs|build|chore` only, never `feat` or `fix`.
  - The header is ≤ 100 characters, in English.
  - The body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Use `git add -f` for anything under `docs/superpowers/`.
- **Working tree:**
  - No bare `git stash`. Use a WIP commit instead, or the tagged form from the environment notes.
  - Never run the repo e2e suites (`pnpm e2e*`, `playwright test`). The probes are scratch scripts.
  - Never restart Storybook `:6007`. It is this worktree's (`packages/design-system`, already running). If a new story is missing, re-check `index.json` after a save; if the indexer broke, report NEEDS_CONTEXT.
- **`$SP`** = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`. The UI SDK clone is `$SP/uisdk` at `220c1a0`.
- **Ported files:**
  - Each one starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.`
  - Each one gets a line in `packages/behaviors/THIRD_PARTY_NOTICES.md`.
  - A file written from scratch gets no header.
- **Reach and dependencies:**
  - No Ark, Zag or `@tanstack/react-virtual` reachable from lab or behaviors code (R99).
  - No new runtime dependency.
  - `createVirtualizer` lives in the root entry. React lives only behind `./react` (`check:types`).
- **React Compiler:**
  - Follow the Rules of React.
  - No hand memo (`useMemo`, `useCallback`, `memo`).
  - No `ref.current` read during render.
  - 0 bailouts in both audits.
- **Test ids and analytics:**
  - Follow the `data-testid` cascade (`docs/test-id-pattern.md`). Turnkey rows get the same `--option` / `--item` ids as hand-written ones.
  - Consumer `data-*` / `aria-*` / `ref` land on the real node (`docs/metrics/contract.md`).
- **No figma URLs** anywhere.
- **Stories:**
  - Lab title `Behaviors Lab/Components/<Name>` or `Behaviors Lab/Primitives/<Name>`.
  - No local wrapper components. No inline arrow callbacks in JSX: named handlers before `return`, and module-level data and helpers.
  - Overlays start closed.
  - PascalCase exports, whose Storybook names are spaced (`VirtualizedSearch` → «Virtualized Search», id `--virtualized-search`).
  - Virtual stories are lab-only, with no DS half, and they stay out of the `lookParity` runs.
- **Gates** (from the repo root). Each must exit 0, and every existing test stays green after every task:
  - `pnpm --filter @wallarm-org/behaviors exec rstest run` (never `pnpm test`, which watches)
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors build`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit` (0 bailouts)
  - `pnpm --filter @wallarm-org/design-system exec rstest run src/lab src/patternBaseline.test.tsx` (R96; includes `noArk.test.ts`)
  - `pnpm --filter @wallarm-org/design-system typecheck`, run after the behaviors build
  - `pnpm --filter @wallarm-org/design-system compiler:audit` (0 bailouts)
  - `pnpm biome check packages/behaviors packages/design-system/src/lab`. Read its full output.
- **Not built:**
  - `findable` (Ctrl+F over unrendered rows);
  - virtualizing DropdownMenu / Menu;
  - moving DS Select, FilterCascade, TreeView or Table onto the kernel virtualizer;
  - a Fenwick tree (`ponytail:` on the O(n) prefix rebuild);
  - a public per-panel ref (R92);
  - committed e2e (R97).

## Review Focus

1. **Reopen with a far selected value.** A virtual Select whose value is `item-5000`:
   - opens with it highlighted;
   - reports `onHighlight` with `index: 4999`;
   - sets the content's `aria-activedescendant` only once the row renders.

   Pinned in Task 4 (`an open on a selected row outside the window reports its index, then names it once mounted`).
2. **Tab into a roving list whose stop scrolled away.** In a turnkey Listbox or flat Tree, focus a row, Tab out, then scroll the list by wheel far from the stop. Tab back in lands on the stop row, which stays rendered (R89).

   Pinned in Task 8 (`the stop row stays rendered while scrolled away, so Tab enters on it`) and probed in Task 11.
3. **Scrolled out vs. filtered out.**
   - A highlighted row that only scrolled out keeps the highlight.
   - The same row filtered out by a search moves the highlight to the first visible row, with reason `'filter'`.

   Pinned in Task 4 (`unmounting the highlighted row keeps it while its key is in the data; a search that drops it recovers`).
4. **The nested opener.** Scroll a virtual level panel so the opener of the next level leaves its window. The opener stays rendered (R89), the next panel stays aligned, and ArrowLeft returns to the opener.

   Pinned in Task 8 (`a nested level keeps its opener rendered while its panel scrolls`) and probed in Task 11.
5. **A canceled or controlled highlight.**
   - A move that `onHighlightChange` cancels fires no `onHighlight` and scrolls nothing.
   - A controlled `highlightedValue` set far down reports its index.

   Pinned in Task 4 (`a canceled highlight reports nothing; a controlled one reports its index`).

---

### Task 1: Measure UI SDK and the lab baseline

**Files:**
- Create `docs/superpowers/specs/2026-11-30-behaviors-lab-step7-measurements.md`.
- Create `$SP/virt-probe-7.cjs`, which is not committed.

- [ ] **Step 1: check the environment.**
  - `curl -sf http://localhost:6007/index.json` must list `behaviors-lab-components-select--with-search`.
  - `lsof -iTCP:6007 -sTCP:LISTEN` must give a cwd under this worktree.
  - If either fails, report NEEDS_CONTEXT. Do not start or restart Storybook.
- [ ] **Step 2: settle whether UI SDK can run.**
  - Record `ls $SP/uisdk/node_modules`. It is absent at planning time.
  - Record the playground script (`apps/playground/package.json` `dev`: `vite --port ${PLAYGROUND_PORT:-5300}`) and `packageManager: pnpm@10.34.5`.
  - With no `node_modules`, follow R95: do not install, and label every U row `source` or `test`. The doc's header states this and the upgrade path.
- [ ] **Step 3: record the UI SDK rows from source and tests.** Each row gives the value and file:line.
  - **U1:** the windowing values of `packages/core/test/rebuilt-blocks.test.ts:105-200`, the six cases Task 2 ports.
  - **U2:** the fixtures:
    - `apps/playground/src/fixtures/{combobox-virtual,command-virtual}/react.tsx`: 10 000 items, a 32 px row, a 240 px window, hand-rolled overscan 4;
    - `tests/fixtures/select.ts` `longItems`, `visibleRows` and `scrollForRow` (the scroll math the probes copy).
  - **U3:** the idref withholding: `select-api.ts:601-610` and `combobox-api.ts:965-976`, plus the mount batching (`combobox-api.ts:345-356`).
  - **U4:** posinset and setsize (`listbox-parts.ts:166-175`). The set size is the filtered count (`combobox.virtual.spec.ts:46-49`).
  - **U5:** the page keys:
    - lists move ±10 (`listbox-keyboard.ts`);
    - an open Select goes to the ends (`select-keyboard.ts:274-285`);
    - the tree has none (`tree-api.ts:292-301`).
  - **U6:** a highlight that only scrolled out is kept (`listbox-engine.ts:759-775`).
  - **U7:** real focus on late mount, in a microtask (`listbox-engine.ts:690-705`; `test/tree.test.ts:759`).
  - **U8:** which highlight reasons call `onHighlight`. Does a pointer move? Is it called before or after the store write (`listbox-engine.ts:588-614`)?
  - **U9:** after a filter, the first row is highlighted (`command.virtual.spec.ts:39-48`), and the Select search does the same (`select-api.ts`).
  - **U10:** trigger-menu scroll on highlight. Is there a scrollIntoView or reveal in `components/trigger-menu/` or in the menu engine?
- [ ] **Step 4: probe the lab and DS on `:6007`.** Use `playwright-core` with the cached Chromium. Then record:
  - **L1:** the row pitch (row height plus gap, in px) of:
    - a lab `SelectOption` (`select--with-search`);
    - a level row (`select--nested`);
    - a `ListboxItem` (`listbox--basic`);
    - a lab `TreeItem` row (`tree--basic`).

    These become the turnkey `estimate` defaults (R91).
  - **L2:** at a 360 px-high viewport, End in the lab `WithSearch` scrolls the content to the last option. Record the viewport `scrollTop` after it.
  - **L3:** the lab scroll-area thumb's `data-overflow-y` and its `--thumb-height` in that state.
  - **L4:** at a 300 px-high viewport, ArrowDown to the last item scrolls the DS `DropdownMenu` (Zag) content, or not. The lab DropdownMenu's `scrollTop` after the same keys.
  - **L5:** PageDown and PageUp in the open DS Select and in the lab Select: the highlighted value after each.
  - **L6:** the time for `select--with-search` to open (an rAF after the click), as the non-virtual baseline for Task 11's performance row.
- [ ] **Step 5: commit.** Run `git add -f docs/superpowers/specs/2026-11-30-behaviors-lab-step7-measurements.md`, then commit `docs(behaviors): record UI SDK virtualization and lab list measurements`.

### Task 2: Kernel virtualizer and `useVirtualizer`

**Files:**
- Create `packages/behaviors/src/behaviors/virtualizer.ts`, ported from UI SDK `virtualizer.ts:89-536` without `findable`, `findableText`, `found` or the `pointerdown`/`keydown` listeners.
- Create `packages/behaviors/src/behaviors/virtualizer.test.ts`, ported from `rebuilt-blocks.test.ts:79-200` with its `scroller()` helper.
- Create `packages/behaviors/src/react/useVirtualizer.ts` and `useVirtualizer.test.tsx`.
- Modify `src/index.ts` and `src/react/index.ts` (the exports), `THIRD_PARTY_NOTICES.md` (the port line), and `scripts/checkPublicTypes.ts` (R99).

**Interfaces:**
- Produces, from `@wallarm-org/behaviors`:
  ```ts
  export type VirtualItem = { index: number; key: string; start: number; size: number };
  export type VirtualAlign = 'auto' | 'start' | 'center' | 'end';
  export interface VirtualizerOptions {
    count: () => number; estimate: (index: number) => number; key?: (index: number) => string;
    overscan?: number /* 4 */; horizontal?: boolean; scrollMargin?: number;
    keep?: () => readonly number[]; onEnd?: () => void; endThreshold?: number /* 10 */;
  }
  export interface Virtualizer {
    items(): readonly VirtualItem[]; size(): number; subscribe(listener: () => void): () => void;
    connect(scroller: HTMLElement): () => void; measure(index: number, el: HTMLElement | null): () => void;
    scrollToIndex(index: number, options?: { align?: VirtualAlign; behavior?: ScrollBehavior }): void;
    refresh(): void; reset(): void;
  }
  export function createVirtualizer(options: VirtualizerOptions): Virtualizer;
  ```
- Produces, from `@wallarm-org/behaviors/react`:
  ```ts
  export function useVirtualizer(options: VirtualizerOptions): {
    items: readonly VirtualItem[]; size: number; virtualizer: Virtualizer };  // R90
  ```
  The instance is created once. Its option getters read the latest options from a box set in a layout effect, as `usePrimitive` does.

- [ ] **Step 1: write the failing tests.**
  - The six UI SDK cases, with their exact values:
    - `renders only the rows in view and the overscan`: size 20000, items 0..6; at scrollTop 1000 the indexes run 48..56, and item[2] is `{ index: 50, start: 1000, size: 20 }`;
    - `items keeps its identity until something changes`;
    - `a measured row moves every row after it, and keeps its size by key`: starts `[0, 20, 70, 90]` and size 110; after the keys are reversed, `b` is at index 2 with size 50;
    - `keep renders a row out of view, and scrollToIndex brings one in`: 900·20+20−100, and `start` 10 → 200;
    - `scrollToIndex puts a row below scrollMargin`: 200, 40+400+10−70, and 40+600+20−100;
    - `onEnd asks for more once per count`.
  - Plus:
    - `a row above the viewport that grows moves scrollTop by the change` (a ResizeObserver stub, V:308-322);
    - `horizontal reads scrollLeft and clientWidth`;
    - `scrollToIndex out of range or before connect does nothing`;
    - `useVirtualizer re-renders a compiled consumer's rows on scroll` (render 10 rows, scroll the stub scroller to 1000, assert the first rendered index is 48);
    - `ref={virtualizer.connect} disconnects on unmount` (no scroll listener left).
- [ ] **Step 2: run the tests.** Run `pnpm --filter @wallarm-org/behaviors exec rstest run src/behaviors/virtualizer src/react/useVirtualizer`. Expected: FAIL, with the modules not found.
- [ ] **Step 3: implement.**
  - Port the file and keep UI SDK's names.
  - Mark the O(n) prefix rebuild with a `ponytail:` comment: "full `starts[]` rebuild per change; Fenwick tree if 100k measured rows stutter".
  - Add the notices line: `src/behaviors/virtualizer.ts and virtualizer.test.ts, from foundation/lists/virtualizer.ts and test/rebuilt-blocks.test.ts (the createVirtualizer cases; without findable)`.
  - Add `@tanstack` to `FORBIDDEN`.
- [ ] **Step 4: run every behaviors gate.** Expected: all pass. `check:types` shows that the root entry does not reach React.
- [ ] **Step 5: commit** `refactor(behaviors): add a list virtualizer ported from UI SDK`.

### Task 3: Select data order, item `index` and page keys

**Files:**
- Modify `packages/behaviors/src/primitives/select/selectPrimitive.ts` (§3.3 #1–#4, #9, #20; R82, R85, R86).
- Modify `packages/behaviors/src/primitives/select/Select.test.tsx`.
- Modify `packages/design-system/src/lab/Select/SelectLevels.tsx`, which switches to `results()`.

**Interfaces:**
- Produces:
  - `ItemProps.index?: number`, so the React `SelectItem` takes `index`.
    - The item gets `aria-posinset = index + 1` and `aria-setsize` = the length of `rows(level)` for its list.
    - Both attributes are present only when `index` is given (UI SDK `positionAttrs`).
  - `SelectOptions.search?: () => { query: string; match?: (label: string, node: PathNode) => boolean } | undefined` (R86).
  - `SelectInternals.results(): PathMatch[] | undefined`: the nested search's matches, cached per tree and query.
  - `SelectInternals.rows(level: string | null | undefined): readonly PathNode[]`. Its argument:
    - `undefined`: the list outside the levels (the flat `items()`, or the `results()` nodes while a search runs);
    - `null`: the top level;
    - a key: that branch's level, with its parent row node first when `parentLabel` is set.

    It returns the visible order with disabled rows included. The keys skip disabled rows.
- Behavior:
  - With any mounted item carrying `index` (R82):
    - the arrows, Home and End index into `rows(levelOf(current))`;
    - the open highlight's `first` / `last` / `selected` is looked up in data (#4).
  - Otherwise `enabled()` stays as it is.
  - PageUp / PageDown act as Home / End in the open list, and the search field keeps its own Home / End (R85).

- [ ] **Step 1: write the failing tests.** Each one renders 1000 flat items with only rows 0..9 mounted, each with `index`.
  - `End highlights item-999 though only 0..9 are mounted`;
  - `Home and PageUp go to the first row, PageDown to the last`;
  - `typeahead reaches an unmounted row by its data label` (`'Item 7'` with labels `Item 0..999`);
  - `an open on the last row (ArrowUp on the trigger) highlights item-999`;
  - `items carry aria-posinset and aria-setsize only with index`;
  - `setsize is the filtered count` (items narrowed to 1 → `aria-setsize="1"`);
  - `a nested level walks its children in data order` (a level of 500 with 10 mounted: End → its last child);
  - `the search results are the data order while a nested search runs` (`search` = `{ query: 'rus' }` → `results()` order, and End reaches the last match);
  - `without index the open list keeps DOM order` (a grouped list whose DOM order differs from `items()`: End → the last row in the DOM).
- [ ] **Step 2: run the tests.** Run `pnpm --filter @wallarm-org/behaviors exec rstest run src/primitives/select`. Expected: the new tests FAIL and the old ones pass.
- [ ] **Step 3: implement.**
  - Add one `order(level)` helper that picks `rows(...)` in data mode and `enabled()` otherwise.
  - In `SelectLevels`, replace its `pathSearch` call with `useSelectState((_s, api) => api.results())`. The lab `Select` passes `search` from `collection.search` (query, plus `filterFn` mapped through `itemOf`, as `SelectLevels` does today).
- [ ] **Step 4: run every gate.** Every existing Select test stays green, lab ones included. If an old test pinned that PageDown does nothing, update it and record the change in the ledger (R85).
- [ ] **Step 5: commit** `refactor(behaviors): walk the open select over its data when items carry an index`.

### Task 4: Select `onHighlight`, unmounted highlights and the withheld idref

**Files:** `selectPrimitive.ts` (§3.3 #5–#8; R83, R84, R88) and `Select.test.tsx`.

**Interfaces:**
- Consumes `rows()` and `order()` from Task 3.
- Produces:
  - `export type ListHighlightDetails = { index: number; event?: Event }` from `@wallarm-org/behaviors`. Listbox and Tree reuse it.
  - `SelectOptions.onHighlight?: (value: string | null, details: ListHighlightDetails) => void` (R83).
  - `SelectState.mounts: number` (`@internal`, R84).
- Behavior:
  - `scrollToHighlight` calls `onHighlight` first, then `scrollToItem` only if the row is mounted (#5).
  - `activate` on an unmounted highlighted row calls `select(key, event)` (#6).
  - `recover` returns early while the key is in `rows()` of its list (#7, R88).
  - The content `aria-activedescendant` names the key only while it is mounted (#8).

- [ ] **Step 1: write the failing tests.**
  - `End reports onHighlight with index 999 before the row mounts`;
  - `aria-activedescendant is absent until the row mounts, then names it` (re-render the slice 990..999);
  - `Enter on an unmounted highlighted row picks it`;
  - `unmounting the highlighted row keeps it while its key is in the data; a search that drops it recovers` (Review Focus 3);
  - `an open on a selected row outside the window reports its index, then names it once mounted` (value `item-5000`, Review Focus 1);
  - `a canceled highlight reports nothing; a controlled one reports its index` (Review Focus 5);
  - `a pointer move fires no onHighlight`;
  - `a non-virtual list re-renders no more on mount than before` (count the renders of a 20-option list on open: equal to the count on the base commit, recorded in the test as a constant).
- [ ] **Step 2: run the tests.** Expected: the new ones FAIL.
- [ ] **Step 3: implement.** Fire `onHighlight` after the store write, as R83 says. Bump `mounts` in `registerItem` and its cleanup only for the highlighted key, batched in one microtask.
- [ ] **Step 4: run every gate.** All pass.
- [ ] **Step 5: commit** `refactor(behaviors): report select highlights by index and keep unmounted ones`.

### Task 5: rovingFocus data mode and the Listbox engine

**Files:**
- Modify `packages/behaviors/src/behaviors/rovingFocus.ts` and `rovingFocus.test.tsx` (§3.3 #10–#13; R85, R88).
- Modify `collections/collection.ts` (a `pageStep` helper).
- Modify `primitives/listbox/listboxPrimitive.ts` and `Listbox.test.tsx` (#14, #15).

**Interfaces:**
- Produces `RovingFocusOptions` additions:
  ```ts
  /** Data order; replaces the DOM sort, labels and disabled (R88). */
  items?: () => readonly { key: string; disabled?: boolean; label?: string }[];
  /** PageUp/PageDown step; none when absent (R85). */
  page?: number;
  /** A non-pointer move, mounted or not: scroll the window to `index`. */
  reveal?: (key: string, details: ListHighlightDetails) => void;
  ```
  It also adds `RovingFocus.index(key: string): number`, which is −1 when the key is not in the data.
- Produces Listbox additions:
  - `ListboxOptions.items?: readonly ListboxItemData[]`, where `ListboxItemData = { value: string; label?: string; disabled?: boolean }`, exported;
  - `onHighlight?: (value: string, details: ListHighlightDetails) => void`;
  - item `index?: number` → `aria-posinset` / `aria-setsize` (setsize = `items.length`).
  - Selection `order` and Ctrl+A use the `items` keys (the enabled ones) while `items` is given.
  - The initial stop resolves from data. A stop key that is not mounted gets focus on first focus, as pending (#15).
  - Listbox passes `page: 10`.

- [ ] **Step 1: write the failing tests.**
  - **rovingFocus:**
    - `data mode: End moves to the last data key and focuses it once it registers` (a microtask);
    - `typeahead reaches an unmounted key by its data label`;
    - `page steps by 10 only when the option is set` (a Tabs-style group without `page` ignores PageDown);
    - `register and unregister do not resort in data mode` (spy on `compareDocumentPosition`: 0 calls over 100 registers);
    - `a focused row that unmounts while in the data does not move focus; one removed from the data falls back`.
  - **Listbox:**
    - `Ctrl+A selects all 1000 keys with 10 mounted`;
    - `Shift+End selects the range to item-999`;
    - `onHighlight reports index 999 on End`;
    - `a selected value outside the window gets focus once its row mounts`;
    - `without items Listbox keeps DOM order` (the existing tests, unchanged).
- [ ] **Step 2: run the tests.** Expected: the new ones FAIL.
- [ ] **Step 3: implement.** Use `items` for the order and the candidates. Cache the stop by the data array's identity. Pending focus lives in a `let pending: string | null`.
- [ ] **Step 4: run every gate.** Every Tabs, Toolbar, RadioGroup, ToggleGroup, Listbox and treeNavigation test stays green.
- [ ] **Step 5: commit** `refactor(behaviors): run roving focus and the listbox over data when items are given`.

### Task 6: Tree flat mode

**Files:**
- Modify `packages/behaviors/src/primitives/tree/treePrimitive.ts` and `Tree.test.tsx` (§3.3 #16–#19; R87).
- Modify `behaviors/treeNavigation.ts`: `focus` goes through roving pending; the JSDoc :30-36 now names the flat mode.
- Modify `src/react/primitives.ts` if the tree parts need a new prop.

**Interfaces:**
- Consumes `createRovingFocus` data mode (Task 5), `visibleTreeRows`, `treeDataNodes` and `createTreeCollection`.
- Produces:
  - `TreeOptions.items?: readonly TreeItemData[]` (flat mode) and `onHighlight?: (value: string, details: ListHighlightDetails) => void`.
  - `TreeApi.rows(): readonly TreeRow[]`, cached by `items` and `expanded` identity.
  - `TreeApi.row(key: string): TreeRow | undefined`.
  - In flat mode, item attrs are:
    - roving `tabIndex`;
    - `aria-level` (`row.level`);
    - `aria-posinset` / `aria-setsize` (`collection.position`);
    - `aria-expanded` for branches.
  - `keydown` goes through `treeNavigation`, plus Enter / Space activate. `disabled` comes from `item.disabled`, and `register` does no `reshape`.
  - Without `items`, the nested mode is byte-for-byte today's.

- [ ] **Step 1: write the failing tests.** The fixture is 100 folders × 100 files with `folder-1` open (the UI SDK example), and rows 0..9 mounted.
  - `End reports the last visible row and focuses it once it renders` (UI SDK `tree.test.ts:759`);
  - `aria-level, aria-posinset and aria-setsize come from the data`;
  - `Right on a closed folder opens it; Left on a file goes to its folder`;
  - `the cascade over unmounted children gives the folder mixed` (check 1 of 100 files in `folder-2`, with no child mounted);
  - `typeahead reaches an unmounted row`;
  - `mounting rows does not re-render every row in flat mode` (render count);
  - `one tab stop in flat mode`;
  - `the nested mode is unchanged` (the existing tests).
- [ ] **Step 2: run the tests.** Expected: the new ones FAIL.
- [ ] **Step 3: implement.** In flat mode `collection()` reads the data. Leave the `group` slot unused there.
- [ ] **Step 4: run every gate.** All pass.
- [ ] **Step 5: commit** `refactor(behaviors): add a flat data mode to the tree primitive`.

### Task 7: Lab composition API and the scroll-area `viewportRef`

**Files:**
- `lab/DropdownMenu/DropdownMenuScrollArea.tsx` (#21, R94);
- `lab/Select/{Select.tsx,SelectContent.tsx,SelectOption.tsx,index.ts,Select.test.tsx}`;
- `lab/Listbox/{Listbox.tsx,ListboxItem.tsx,index.ts,Listbox.test.tsx}`;
- `lab/Tree/{Tree.tsx,TreeItem.tsx,index.ts,Tree.test.tsx}`;
- `lab/testing/arkReach.ts` and `lab/noArk.test.ts` (R99).

**Interfaces:**
- **`DropdownMenuScrollArea`:** `viewportRef?: Ref<HTMLDivElement>`, merged through `mergeRefs`.
- **Lab Select:**
  - `onHighlight?: (value: string | null, details: ListHighlightDetails) => void` on `Select`.
  - `SelectOption`'s `index?: number`.
  - `SelectContent`:
    - `viewportRef?: Ref<HTMLDivElement>`;
    - `contentClassName?: string`;
    - `children?: ReactNode | ((state: { items: SelectDataItem[] }) => ReactNode)`. The items are `rows(undefined)` mapped through `itemOf`: the visible, filtered list.
- **Lab Listbox:**
  - `items?: ListboxItemData[]`, where `ListboxItemData` is extended with `description?: string` for the default row;
  - `onHighlight`;
  - `ListboxItem`'s `index?: number`;
  - `children?: ReactNode | ((state: { items: ListboxItemData[] }) => ReactNode)`.
- **Lab Tree:**
  - `items?: TreeItemData[]` (flat mode, R87), `onHighlight`, and `children` as flat `TreeItem` rows.
  - In flat mode `TreeItem` reads its depth from `api.row(value)?.level` (its `TreeDepthProvider`). Nested `TreeItem` children in flat mode give a dev warning.
  - Re-export `visibleTreeRows` and `type TreeItemData` from `lab/Tree/index.ts`.
- **Reach gate:** `arkReach` also flags `@tanstack/react-virtual`.

- [ ] **Step 1: write the failing tests.**
  - `DropdownMenuScrollArea forwards viewportRef to the scroller`;
  - **Lab Select:**
    - `lab Select: a hand-written window over 1000 items reaches item-999 by End` (a test component built on `useVirtualizer` and the stubbed scroller from Task 2);
    - `SelectContent's render function gets the filtered items`;
    - `SelectOption index sets posinset and setsize`;
  - **Lab Listbox:**
    - `lab Listbox with items: Ctrl+A selects every item`;
    - `the render function gets the items`;
  - **Lab Tree:**
    - `lab Tree flat mode indents by level and cascades over data`;
    - `the nested lab Tree is unchanged` (the existing tests);
  - `noArk flags a lab file that imports @tanstack/react-virtual`;
  - the data-testid cascade: hand-written rows get `{id}--option` / `{id}--item`.
- [ ] **Step 2: run the tests.** Expected: the new ones FAIL.
- [ ] **Step 3: implement** the props above.
- [ ] **Step 4: run every gate.** All pass, with `lookParity` and `checkPattern` unchanged on every existing story.
- [ ] **Step 5: commit** `refactor(design-system): give the lab Select, Listbox and Tree UI SDK's virtual list API`.

### Task 8: The turnkey `virtual` prop

**Files:**
- Create `packages/design-system/src/lab/virtual.tsx`: the shared window (`resolveVirtual`, the `VirtualOptions` type, and a `VirtualRows` part that renders the sizer and the absolute rows from `useVirtualizer`).
- Modify `lab/Select/{Select.tsx,SelectContext.ts,SelectContent.tsx,SelectLevels.tsx,SelectLevelParts.tsx,Select.test.tsx}`.
- Modify `lab/Listbox/{Listbox.tsx,Listbox.test.tsx}` and `lab/Tree/{Tree.tsx,Tree.test.tsx}`.

**Interfaces:**
- Produces `export type VirtualOptions = { estimate?: number; overscan?: number }` and `virtual?: boolean | VirtualOptions` on `Select`, `Listbox` and `Tree`, with the R91 defaults.
- `VirtualRows` takes:
  - `count`;
  - `keyAt(index): string`;
  - `keep(): number[]` (R89);
  - `scroller`: the element its `connect` binds to;
  - `children: (row: VirtualItem) => ReactNode`.

  It calls `virtualizer.refresh()` in a layout effect keyed on the visible array (R90), and answers `onHighlight` with `scrollToIndex(index)` while still calling the consumer's.
- Geometry follows R93. Select's flat and level rows use `contentClassName='h-auto min-h-full'` (R94).

- [ ] **Step 1: write the failing tests.** jsdom with the stubbed scroller from Task 2.
  - `Select virtual renders fewer than 30 of 10000 options, with aria-setsize 10000`;
  - `Select virtual: 50 ArrowDowns highlight Item 50 with posinset 50, and the idref names it`;
  - `Select virtual with search: filtering to 9999 gives setsize 1`;
  - `Select virtual nested: each panel windows its level, and End in a 1000-row level reaches the last row`;
  - `a nested level keeps its opener rendered while its panel scrolls` (Review Focus 4);
  - `Listbox virtual: End focuses the last item once it renders`;
  - `the stop row stays rendered while scrolled away, so Tab enters on it` (Review Focus 2, Listbox and Tree);
  - `Tree virtual: 100×100, End lands on the last row, focused`;
  - `virtual without items warns once and renders every row` (Listbox, Tree);
  - `Select virtual with SelectContent children warns and renders them`;
  - `turnkey rows carry the consumer data-testid cascade`;
  - `the non-virtual components render the same DOM as before` (the snapshot of `listbox--basic`'s and `select--basic`'s rendered rows is equal with `virtual` absent).
- [ ] **Step 2: run the tests.** Expected: the new ones FAIL.
- [ ] **Step 3: implement.** `VirtualRows` is the only place that calls `useVirtualizer`. Each component passes its `keep`. No hand memo.
- [ ] **Step 4: run every gate.** Both compiler audits report 0 bailouts.
- [ ] **Step 5: commit** `refactor(design-system): add a virtual prop to the lab Select, Listbox and Tree`.

### Task 9: DropdownMenu highlight reveal

**Files:**
- Create `packages/behaviors/src/behaviors/scrollToItem.ts`, moved from `selectPrimitive.ts:273-292` with its JSDoc. It is internal and not exported from `index.ts`.
- Modify `primitives/select/selectPrimitive.ts` (it imports the helper) and `primitives/menu/menuPrimitive.ts` and `Menu.test.tsx` (R98).
- Modify `lab/DropdownMenu/DropdownMenu.test.tsx`.

**Interfaces:**
- Produces `scrollToItem(item: HTMLElement, content: HTMLElement): void` (internal).
- The menu's `highlight()` calls it after the store write when `reason !== 'pointer'` and the menu is open. It is skipped while `highlightedValue` is controlled and the change is canceled.

- [ ] **Step 1: write the failing tests.**
  - `menu: ArrowDown to an item below the fold scrolls the content to it` (stubbed rects);
  - `menu: a pointer highlight does not scroll`;
  - `lab DropdownMenu: keyboard reveal in a long menu`;
  - the select tests from Tasks 3–4 stay green after the move.
- [ ] **Step 2: run the tests.** Expected: the new ones FAIL.
- [ ] **Step 3: implement.** Do the move and the call.
- [ ] **Step 4: run every gate.** All pass.
- [ ] **Step 5: commit** `refactor(behaviors): scroll a menu's highlighted item into view`.

### Task 10: Stories and docs

**Files:**
- `lab/Select/Select.stories.tsx`: add `Virtualized`, `VirtualizedSearch`, `VirtualizedNested` and `VirtualizedComposition`, and update the gaps line at `:52`.
- `lab/Listbox/Listbox.stories.tsx`: add `Virtualized` and `VirtualizedMeasured`. `Virtualized` is `multiple`, controlled, and prints `{n} selected` under the list (`data-testid='selected-count'`) for Task 11.
- `lab/Tree/Tree.stories.tsx`: add `Virtualized` (flat, 100×100).
- Create `lab/primitives/Virtualizer.stories.tsx`: `Ledger`, 10 000 fixed rows on the bare kernel, after UI SDK `examples/behaviors/react/virtualizer.tsx`.
- `lab/Select/API.md`, `lab/Listbox/API.md` (replace `:151`), `lab/Tree/API.md`, `lab/DropdownMenu/API.md` (the reveal).
- `lab/README.md`:
  - `:185` and `:283`: the deferral lines become what step 7 ships;
  - one line for the R93 style exception;
  - the wiring table row for the virtualizer.
- `packages/behaviors/THIRD_PARTY_NOTICES.md`: re-check that every port is listed.

- [ ] **Step 1: write the stories.**
  - Data is generated at module level (`Array.from`, 10 000 items `Item 1..10000`, the UI SDK labels).
  - Handlers are named before `return`. Overlays start closed. No wrapper components.
  - Each overview lists the rulings that differ from a non-virtual component:
    - R85, the page keys;
    - R87, the flat Tree keymap;
    - R91, no windowed groups;
    - R92, nested windows by the prop only.
  - **`VirtualizedComposition`:**
    - the hand-written window: `useVirtualizer` in the story function, with `ref={virtualizer.connect}` through `viewportRef`;
    - `onHighlight` → `scrollToIndex`;
    - the render function → `SelectOption index`.
  - **`VirtualizedMeasured`:** the one measured-row story. Descriptions of one to four lines, rows measured by `measure`.
- [ ] **Step 2: check that the new stories are in `index.json`** on `:6007`, under spaced names and ids `--virtualized`, `--virtualized-search`, `--virtualized-nested`, `--virtualized-composition`, `--virtualized-measured` and `primitives-virtualizer--ledger`.
- [ ] **Step 3: update the docs** listed above. Each API.md gains:
  - a «Virtualization» section: the composition API, the `virtual` prop, its defaults from L1;
  - the named differences.
- [ ] **Step 4: run every gate.** All pass. Run `grep -rn 'no virtualization' packages/design-system/src/lab`: expected, no hits.
- [ ] **Step 5: commit** `docs(design-system): show and document virtual lists in the behaviors lab`.

### Task 11: Probes against the lab and UI SDK

**Files:**
- Create `$SP/virt-parity-7.cjs`, which is not committed.
- Modify `docs/superpowers/specs/2026-11-30-behaviors-lab-step7-measurements.md`: add a §Probes table.
- Fix in `lab/*` or `primitives/*` whatever a ✗ reveals.

- [ ] **Step 1: port the UI SDK specs** onto `behaviors-lab-components-select--virtualized-search`, using the same assertions and roles.
  - From `combobox.virtual.spec.ts`:
    - fewer than 30 options, with `aria-setsize="10000"` after ArrowDown opens;
    - 50 ArrowDowns: `Item 50` has `data-highlighted`, `aria-posinset="50"`, and the content's `aria-activedescendant` equals its id;
    - `fill('9999')` in the search field: `Item 9999` is visible, with `aria-setsize="1"`.
  - From `command.virtual.spec.ts`:
    - typing `Item 9999` puts it first and highlighted (lab search order is the collection's; R86).
- [ ] **Step 2: add the lab-only probes.**
  - **Tree** (`tree--virtualized`):
    - End lands on the last row, which is `document.activeElement`;
    - `aria-level` / `aria-posinset` / `aria-setsize` match the data.
  - **Listbox** (`listbox--virtualized`):
    - Ctrl+A makes `selected-count` read `10000 selected`;
    - focus one row, wheel 5 000 px: `document.activeElement` stays on it;
    - Tab out and back in: focus lands on the stop (Review Focus 2).
  - **Nested** (`select--virtualized-nested`): scroll the first panel, and the second panel stays aligned with its opener (Review Focus 4).
  - **Reopen** (Review Focus 1): pick `Item 5000`, close and reopen. It is highlighted, in view, and named by the idref.
  - **Thumb:** the scroll-area thumb has `data-overflow-y` and a `--thumb-height` under 50 px with 10 000 rows (R94).
  - **Performance:** the time from a wheel to the next frame over 20 steps of 2 000 px in `select--virtualized` and `listbox--virtualized`. Record the median and the max beside L6. A max over 50 ms is a ✗ (risk: the rovingFocus resort, R88).
  - **DropdownMenu reveal:** the L4 scenario now scrolls in the lab.
- [ ] **Step 3: record the UI SDK half.** Run the Step 1 scenarios against UI SDK only if Task 1 found the playground runnable (R95). Otherwise, mark each row's oracle column `test: <spec>:<line>`. The lab's ✓ must then match the spec's assertion.
- [ ] **Step 4: report a ✓ / ✗ table** in the measurements doc. Fix every ✗ that is not a named ruling, and re-run every gate.
- [ ] **Step 5: commit.**
  - The probe table, with `git add -f`: `docs(behaviors): record the step 7 virtualization probes`.
  - Any fixes go in a separate `refactor(…)` commit before it.
