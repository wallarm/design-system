# Behaviors Lab step 8 (paging, server search, find-in-page as in UI SDK): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** add the three UI SDK list features that step 7 left out:
- paged loading through `onLoadMore` and `status`;
- server search through `createAsyncOptions` and `filter: false`;
- `findable` find-in-page for virtual lists.

They land in the kernel first, then in the lab Select, Listbox and Tree.

**Architecture:**
- **Kernel.** Port these as framework-free behaviors: `createLoadMore`, `createAsyncOptions`, `findableRows` and the virtualizer's `findable` additions. Add one React hook, `useAsyncOptions`.
- **Primitives.** Each primitive owns one `createLoadMore` gate. Two things call the gate:
  - its highlight path, when the highlight lands on the last row or presses against the clamped end;
  - a capture scroll listener on its list scroller.
- **Lab.** The lab passes props through and draws status rows by reusing the DS FilterCascade loading and error look that lazy Select levels already use.

**Tech stack:** as step 7. TypeScript, React 19 with React Compiler, Rstest with jsdom, Storybook on `:6007`, and `playwright-core` for the probes.

**Spec (binding):** `docs/superpowers/specs/2026-11-30-behaviors-lab-step8-paging-search-find-design.md`. Its §6 holds rulings R100–R114.

**Recon:** `$SP/step8-recon/`, where `$SP` is `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`.
- Read `synthesis.md` first. §2 has the exact API, §3 the DS look of the status rows, §4 the changes by file:line (line numbers are against commit `572d0cce`; re-find a line by its code if it has moved) and §6 the tests.
- Per topic: `uisdk-loadmore.md`, `uisdk-async.md`, `uisdk-findable.md`, `kernel-lab-fit.md`, `ds-oracle.md`.
- UI SDK clone: `$SP/uisdk`.

**Ledger:** `.superpowers/sdd/2026-11-30-behaviors-lab-step8-paging-search-find/progress.md`.

## Global Constraints

- Commits use only refactor, test, docs, build or chore. The header is at most 100 characters, and the body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never push. Never run a bare `git stash`. Use `git add -f` for docs/superpowers.
- Every file ported from UI SDK starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and gets an entry in `packages/behaviors/THIRD_PARTY_NOTICES.md`.
- No Ark, Zag or `@tanstack/*` in `packages/behaviors` or `packages/design-system/src/lab`, and no new runtime dependency. `noArk.test.ts` and `check:types` must stay green.
- **Absent new props ⇒ byte-identical DOM.** The "same DOM as before" tests and snapshots stay unchanged.
- Kernel names are UI SDK names: `createLoadMore`, `reached`, `bind`, `onLoadMore`, `status`, `ListStatus`, `createAsyncOptions`, `useAsyncOptions`, `setQuery`, `reload`, `loadMore`, `cancel`, `hasMore`, `findable`, `findableText`, `found`.
- Constants: the load-more scroll threshold is `40` px, the async debounce defaults to `200` ms, and findable groups hold `100` rows.
- Announcements: `'Loading'` while loading and `'Couldn’t load more.'` on an error, polite, through the kernel `announce`.
- The status-row look copies DS `FilterCascadeLevel` loading and error rows (`ds-oracle.md`). Test ids are `{id}--loading-more`, `{id}--load-error` and `{id}--retry`.
- Gates before each commit:
  - `pnpm --filter @wallarm-org/behaviors test`, plus `typecheck`;
  - the affected DS lab tests (`pnpm --filter @wallarm-org/design-system exec rstest run src/lab src/patternBaseline.test.tsx`) and its typecheck;
  - `pnpm exec biome check` on changed files;
  - 0 React Compiler bailouts in behaviors and none new in lab.
- Stories: overlays start closed, no wrapper components, no inline arrow callbacks in JSX, and fake fetchers at module scope.
- Never run the repo e2e or e2e:docker suites. Headless `playwright-core` scripts against `http://localhost:6007` are allowed. Do not start or stop Storybook.

## Review Focus

1. **Nested Select.** Scrolling a deep panel to its end must not call the root `onLoadMore` (R103).
2. **Page appended while highlighted.** When a page is appended with the highlight on the old last row, the highlight stays on that row: it does not jump, and it does not trigger a second load.
3. **Retry after an error.** End, ArrowDown, the Retry button and a scroll each retry once. Without an error, repeating any of them never asks twice for the same count.
4. **Server results with nested items.** They are never filtered again by `pathSearch` (R106).
5. **Findable layers with status rows.** When status rows render after the sizer, the findable layers stay in row order (R109).

Each line is pinned by a test in the task named in its row of `synthesis.md` §6.

---

### Task 1: Kernel `createLoadMore`

**Files:**
- Create: `packages/behaviors/src/behaviors/loadMore.ts`, `packages/behaviors/src/behaviors/loadMore.test.ts`.
- Modify: `packages/behaviors/src/index.ts` (exports) and `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces):**
- `type ListStatus = 'idle' | 'loading' | 'error'`.
- `createLoadMore({ count(): number; status(): ListStatus | undefined; onLoadMore(): (() => void) | undefined }): LoadMore`.
- `LoadMore = { reached(): void; bind(el: HTMLElement, accept?: (target: HTMLElement) => boolean): () => void }`.

- [ ] **Step 1. Write failing tests.** Port UI SDK `listbox-rows.test.ts:180-213` as the matrix:
  - count 20 / idle, reached twice → 1 call;
  - status loading at 40 → still 1;
  - idle at 40 → 2;
  - error at 40, reached twice → 3 then 4.
  
  Then add:
  - a capture scroll on a descendant at `scrollTop + clientHeight >= scrollHeight - 40` → reached, and at 41 px from the end → not;
  - `accept` returning false → nothing (R103);
  - no `onLoadMore` → nothing;
  - count drops from 40 to 20, then idle → reached again (R107).
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.** Port `U/packages/core/src/foundation/lists/listbox-search.ts:237-281` and add the two documented divergences (`accept`, count-drop re-arm). JSDoc in the style of `virtualizer.ts`.
- [ ] **Step 4. Run the gates. Commit:** `refactor(behaviors): port UI SDK createLoadMore`.

### Task 2: Kernel `createAsyncOptions` and `useAsyncOptions`

**Files:**
- Create: `packages/behaviors/src/behaviors/asyncOptions.ts` and its `.test.ts`, `packages/behaviors/src/react/useAsyncOptions.ts` and its `.test.tsx`.
- Modify: the `index.ts` exports (root and react) and `THIRD_PARTY_NOTICES.md`.

**Interfaces (produces):**
- `createAsyncOptions<Item>(load: (query: string, ctx: { signal: AbortSignal; page: number }) => Promise<Item[] | { items: Item[]; hasMore?: boolean }>, options?: { debounce?: number; query?: string; immediate?: boolean })` returns `{ getState(): AsyncOptionsState<Item>; subscribe(fn): () => void; setQuery(q: string): void; reload(): void; loadMore(): void; cancel(): void }`.
- `AsyncOptionsState<Item> = { query; items: Item[]; status: ListStatus; error?: unknown; hasMore: boolean }`.
- `AsyncOptionsStatus = ListStatus`.
- `useAsyncOptions(load, options?)` returns `AsyncOptionsState<Item> & { setQuery; reload; loadMore }`.

- [ ] **Step 1. Write failing tests.** Port UI SDK `listbox.test.ts:627-699` with fake timers:
  - typing waits 200 ms and only the latest answer lands, because aborted answers are dropped;
  - status is `loading` from the key press on, and `cancel()` returns it to idle;
  - old items stay while the next load runs;
  - an error is reported and keeps both the items and `hasMore`;
  - `loadMore` appends page 1 and 2, and does nothing when `!hasMore` or while loading;
  - **a failed page is requested again, not skipped (R105)**;
  - `setQuery` with the same text while loading does nothing;
  - `reload()` runs page 0 without the debounce.

  For the hook, port UI SDK `react/test/lifecycle.test.tsx:561`:
  - `renderToString` shows `loading` and makes 0 calls;
  - mounting under StrictMode makes exactly 1 load;
  - unmount aborts the request.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.** Port `U/.../async-options.ts` and `U/packages/react/src/async-options.ts`. Move `page = next` into the success branch (R105) and name the divergence in the header.
- [ ] **Step 4. Run the gates. Commit:** `refactor(behaviors): port UI SDK createAsyncOptions and useAsyncOptions`.

### Task 3: Select primitive paging

**Files:**
- Modify: `packages/behaviors/src/primitives/select/selectPrimitive.ts` (synthesis §4 rows 5–10) and `Select.test.tsx`.

**Interfaces:**
- Consumes `createLoadMore` (Task 1).
- Produces:
  - Select options `onLoadMore?: () => void` and `status?: ListStatus`;
  - the content `bind` pages only for a scroll target matching `[data-load-more]`;
  - `aria-busy="true"` on the flat content `role=listbox`, and on the top level (`parent === null`) while `status === 'loading'`;
  - `retry-trigger` with no `parent` calls `loadMore.reached()`;
  - the gate's `count` is the length of the visible top or search list.

- [ ] **Step 1. Write failing tests.** These are synthesis §6, Select primitive 1–7:
  1. End to the last row → 1 call, and the highlight stays on that item after a page is appended;
  2. hovering the last row → 1 call;
  3. a disabled last row → the last enabled row triggers it;
  4. last page, count unchanged → no more calls;
  5. `aria-busy` is present while loading and absent when idle or without the prop;
  6. on `error`, End again → retry (R104), and a Retry with no parent → retry;
  7. nested: scrolling a deep panel → 0 calls (R103), and scrolling the `[data-load-more]` top panel → 1.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement** at the sites listed in §4 rows 5–10. Call `reached()` after the highlight store is set and before the pointer early-out. In `move()`, call it at the clamped end. Add the bind inside `whileOpen`.
- [ ] **Step 4. Run the gates. All 133 existing Select tests stay green. Commit:** `refactor(behaviors): page the select list through createLoadMore`.

### Task 4: Listbox and Tree primitive paging

**Files:**
- Modify: `packages/behaviors/src/behaviors/rovingFocus.ts` (an optional clamped-end callback with no `preventDefault`), `primitives/listbox/listboxPrimitive.ts`, `primitives/tree/treePrimitive.ts`, and their tests.

**Interfaces:**
- Consumes Task 1.
- Produces the same options `onLoadMore` and `status` on Listbox and on flat-mode Tree:
  - the root `bind` adds the capture scroll listener, with no `accept`;
  - root `aria-busy` while loading;
  - a highlight or focus on the last data row → `reached()`;
  - the clamped End or ArrowDown → `reached()`.

- [ ] **Step 1. Write failing tests.**
  - End → 1 call.
  - A root scroll capture within 40 px → 1 call.
  - The clamped ArrowDown on `error` → retry.
  - Without the props: no `aria-busy`, no listener, pinned DOM unchanged.
  - `rovingFocus.test.tsx:194` stays as it is.
  - Tree in nested (non-flat) mode ignores `onLoadMore` and gives a dev warning, once per mount.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement** at the sites listed in §4 rows 11–13.
- [ ] **Step 4. Run the gates. Commit:** `refactor(behaviors): page listbox and flat tree through createLoadMore`.

### Task 5: Lab Select status rows and paging props

**Files:**
- Modify:
  - `packages/design-system/src/lab/Select/SelectLevels.tsx`: extract the loading and error rows into `SelectLevelParts.tsx` as `LevelLoading` and `LevelError({ onRetry })`, keeping the DOM unchanged for levels;
  - `SelectContent.tsx`, `Select.tsx`, `API.md`, `Select.stories.tsx`;
  - the tests, including `src/lab/testing/lookParity.test.tsx`.

**Interfaces:**
- Consumes Task 3.
- Produces:
  - lab `Select` props `onLoadMore` and `status`;
  - status rows after the last row (after the virtual sizer when `virtual` is on) in the flat list, the top panel and the search list, with test ids `{id}--loading-more`, `{id}--load-error` and `{id}--retry`;
  - `data-load-more` on the scroller of the flat viewport, the top panel and the search list;
  - `SelectEmptyState` hidden while loading.

- [ ] **Step 1. Write failing tests.**
  - `status='loading'` → 3 skeleton rows after the last option, and none of them is an option.
  - `error` → "Couldn’t load" and a Retry button; a click calls `onLoadMore`.
  - The empty state is hidden while loading.
  - With `virtual`, the rows come after the sizer.
  - Look parity with the DS FilterCascadeLevel classes.
  - Without the props, the DOM is the same as before.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.** Add the `InfiniteScroll` story: 10k items arrive in pages of 50 from a module-scope fake fetcher that uses `useAsyncOptions`, with `virtual`. Add an "Infinite scroll" section to `API.md`.
- [ ] **Step 4. Run the gates. Commit:** `refactor(design-system): page the lab Select with status rows`.

### Task 6: Lab Listbox and Tree paging props

**Files:**
- Modify: `lab/Listbox/Listbox.tsx`, `lab/Tree/Tree.tsx`, their `API.md`, stories and tests.

**Interfaces:**
- Consumes Tasks 4 and 5 (`LevelLoading`/`LevelError`, which move to `lab/primitives` or another shared lab spot if Select-only imports would cross components).
- Produces the same props, rows and test ids on Listbox and Tree. In Tree, the "No results" row is hidden while loading.

- [ ] **Step 1. Write failing tests.** Use the Task 5 list adapted to each component. Also cover the Tree dev warning in nested mode.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.** Add the `InfiniteScroll` stories (with `virtual`). `API.md` must note that scroll paging needs `virtual` or a scrolling root.
- [ ] **Step 4. Run the gates. Commit:** `refactor(design-system): page the lab Listbox and Tree`.

### Task 7: Server search on the lab Select

**Files:**
- Modify: `lab/Select/useSelectSearch.ts`, `Select.stories.tsx`, `API.md`, tests.

**Interfaces:**
- Consumes Tasks 2 and 5.
- Produces `useSelectSearch(collection, { filter: false, ... })`:
  - it returns the collection unfiltered, keeping the same items reference;
  - `search.in` is forced to `'top'`, even for nested items;
  - it is searchable regardless of `searchThreshold`.

- [ ] **Step 1. Write failing tests.**
  - The items reference is unchanged.
  - A nested collection with a query is not filtered again by the kernel `pathSearch` (R106).
  - The list is searchable below the threshold.
  - Story fixture: typing → `aria-busy` → results → scrolling pages through `loadMore`.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.** Add the `AsyncSearch` story: `useAsyncOptions` with a module-scope fake server search that has latency, and `onChange` of `SelectSearchInput` calls `setQuery`. Add a "Server search" section to `API.md`.
- [ ] **Step 4. Run the gates. Commit:** `refactor(design-system): server search for the lab Select`.

### Task 8: Kernel findable

**Files:**
- Create: `packages/behaviors/src/behaviors/findableRows.ts` and `virtualizer.find.test.ts`.
- Modify: `virtualizer.ts` (synthesis §4 rows 14–17), `THIRD_PARTY_NOTICES.md`, `README`/JSDoc.

**Interfaces (produces):**
- `VirtualizerOptions.findable?: (index: number) => string | readonly string[]`.
- `VirtualItem.found?: true`.
- `connect(scroller, options?: { findable?: boolean; layers?: HTMLElement })`: `layers` is the parent for the stand-in layers and defaults to the scroller (R109).
- `findableText(index: number, el: HTMLElement | null, part?: number): () => void`.
- `useVirtualizer` keeps its API as it is; `found` flows through `items()`.

- [ ] **Step 1. Write failing tests.** Port all 16 scenarios of UI SDK `packages/core/test/virtualizer-find.test.ts` (keep its `onbeforematch` prototype stub). Add three more:
  - a match far below the estimates while the step-7 re-scroll target is live settles on that row;
  - pointerdown ends `found`;
  - a disconnect before the lazy chunk resolves attaches nothing.

  All 14 existing virtualizer tests and 3 useVirtualizer tests stay green.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.** Port the module, which is imported lazily (R110). `host.reveal` maps to our `scrollTo(index, 'center', 'instant')`.
- [ ] **Step 4. Run the gates, including `check:types` and the 0-bailout audit. Commit:** `refactor(behaviors): port UI SDK findable rows into the virtualizer`.

### Task 9: Lab `virtual.findable`

**Files:**
- Modify: `lab/virtual.tsx`, the default row renders in Select, Listbox and Tree, `API.md`, stories and tests.

**Interfaces:**
- Consumes Task 8.
- Produces:
  - `VirtualOptions.findable?: boolean`, default false;
  - `VirtualRows` renders a lab-owned wrapper that holds only the sizer and passes it as `layers` (R109);
  - each row gets `data-found` when found;
  - the default row label is an empty span filled by `findableText(i, el)` from the component's label getter (R111).

- [ ] **Step 1. Write failing tests.**
  - With `findable`, each label Text node exists exactly once, and the visible text equals the label.
  - The stand-in layers sit inside the wrapper, before and after the sizer, and the status rows come after the wrapper.
  - Without `findable`, the DOM is the same as the step-7 virtual DOM.
  - `noArk` stays green.
- [ ] **Step 2. Run the tests and see them fail.**
- [ ] **Step 3. Implement.** Add the `FindInPage` stories for Listbox and Tree with 10k rows. The Select doc says Ctrl+F only searches open content (R114).
- [ ] **Step 4. Run the gates. Commit:** `refactor(design-system): find in page for virtual lab lists`.

### Task 10: Probes, measurements and docs

**Files:**
- Create: `docs/superpowers/specs/2026-11-30-behaviors-lab-step8-measurements.md`.
- Modify: `packages/design-system/src/lab/README.md` (step 8 section, the deferral line for `findable` removed) and `packages/behaviors/README.md` if it lists behaviors.

- [ ] **Step 1. Write and run headless `playwright-core` probes** against `:6007` (scripts in the scratchpad, not the repo):
  - port UI SDK `tests/specs/list.rows.spec.ts:232-282` onto the lab Select, Listbox and Tree `InfiniteScroll` stories: keyboard to the last row loads page 2, wheel to the end shows the loading rows and then more rows, and the last page loads no more;
  - Select `AsyncSearch`: typing gives `aria-busy`, and only the latest results land;
  - findable: dispatch `beforematch` on a stand-in for row 5000 from `page.evaluate`; the row must be rendered, centred and carry `data-found`; then pointerdown clears it;
  - one probe for the real find bar is not possible, so record it as such;
  - wheel performance on `InfiniteScroll` while pages land: median and max frame times, against the step-7 numbers.
- [ ] **Step 2. Record** each scenario's result and the oracle row (`test: <uisdk spec>:<line>`) in the measurements doc. Fix any failing scenario in the owning area, with a test, before you record it as passing.
- [ ] **Step 3. Update the docs. Commit:** `docs(behaviors): record step 8 probes and update the lab README`.
