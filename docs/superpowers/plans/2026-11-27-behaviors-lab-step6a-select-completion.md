# Behaviors Lab step 6a (finish Select): implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** everything step 5 deferred that FilterCascade has now runs on the `select` engine. That covers lazy levels owned by the engine, the parent option row, `searchIn: 'top'`, `searchThreshold`, group labels in levels, sections with checkbox items and composable rows and levels. The parked step-5 gaps are closed too.

**Architecture:**
- **Lazy load model.** It lives in one kernel helper, `behaviors/lazyChildren.ts`, ported from UI SDK tree `loadChildren` (`AbortSignal`, loaded cache, failed set, retry). The `select` primitive owns one instance. The loaded children are grafted into a **merged tree**, and every kernel reader of `items()` reads the merged tree.
- **Load status.** It is kept per branch key in `SelectState`. Levels carry `status`, and the `level` slot gets `aria-busy`.
- **Parent option row.** It is a virtual node that the kernel prepends to every branch level. Its key is per branch, so R27 holds.
- **Lab side.** The lab maps consumer items to nodes and draws the skeleton, error and Retry rows, plus the FilterCascade-shaped composition parts.

**Tech stack:** as step 5: TypeScript, React 19 with React Compiler, Rstest with jsdom, Storybook `storybook:lab` on :6007 as the oracle, probed with headless Playwright.

**Spec (binding):** `docs/superpowers/specs/2026-11-27-behaviors-lab-step6-design.md`, part **6a** only. Step 6b (Field, inputs, content levels) is a separate plan.

**Recon** (read the one your task names): `$SP/step6-recon/`:
- `cascade-rest.md`: FilterCascade features with file:line, and where each plugs into the kernel and lab;
- `parked.md`: §A4, §A5 and §B1–B8 are the items closed here, §C stays as named;
- `uisdk.md` §3: the tree `loadChildren` model.

Read also `$SP/step5-ledger.md` (rulings R7–R38) and the step-5 measurements `docs/superpowers/specs/2026-11-26-behaviors-lab-step5-ark-measurements.md`. Its "Lazy level" and "Search (ScopeFilter)" rows are already measured.

## Rulings made while planning (spec §5 left them to the builder)

Each ruling that names a Task 1 row is a default. If Task 1 measures something else, the measured value wins and the task records the change in the ledger.

- **R39. Consumer contract, FilterCascade's; mechanics, UI SDK's.** The kernel `loadChildren(value, path, { signal })` **returns** the children, as FC does. UI SDK's returns nothing and the app mutates its rows, which does not fit data-driven items. From UI SDK the plan keeps the `AbortController` per key, the sync-result path, the sync-throw → failed path, aborted results ignored, and the loaded cache with no invalidation.
- **R40. Dedupe and retry, FilterCascade's.**
  - A highlight while a load is in flight does not call again and does not cancel. UI SDK's re-press cancel is a tree-click behavior, and a highlight is not a press.
  - A failed branch is not reloaded by a new highlight; only Retry reloads it (FC `load(node, force)`).
  - Measured in Task 1 (row L5). If unmeasurable, use this default.
- **R41. Abort.** No abort on close: an in-flight load finishes and is cached, so reopening shows it, as FC. Root disconnect (unmount) aborts every running load and ignores the result. FC has no guard here, so the lab improves on it.
- **R42. Lazy marker.** The kernel uses `PathNode.lazy?: true`: children unknown until loaded. Known `children` win over a load (FC `lib.ts:104`). The lab collection takes FC's accessor `hasChildren?: (item) => boolean`.
  - A branch loaded **empty** becomes a leaf (no ›, a click picks it), as FC/Zag (`cascade-rest.md` (a) "Loaded empty").
  - Task 1 row L7 confirms this from source.
- **R43. Keyboard on a loading branch.**
  - ArrowRight on an unloaded branch loads it and leaves the highlight on the branch, or on its parent row when `parentLabel` is set (measured, step-5 "Lazy level" row).
  - When the children arrive, the highlight does **not** move into the level; UI SDK's `stepInto` is not ported. Task 1 row L3 confirms. If FC moves it, port `stepInto`.
  - Enter on a loading branch only highlights it, as on any branch without `allowParentSelection`.
- **R44. The parent row stays mounted while its level loads or fails.** FC replaces the whole level body, parent row included, with the skeleton. Yet Zag has already highlighted that row, so `aria-activedescendant` names a node that is not in the page. That is an oracle bug and is not copied. The lab draws the parent row above the skeleton and error rows. Task 1 row P4 records FC's look.
- **R45. `aria-busy="true"` goes on the `role=group` level** (spec §2). FC puts it on an inner div, a named difference.
- **R46. Announcements, UI SDK's.** They go through `behaviors/announce.ts`, politely: `'Loading'` on start and ``` `Couldn’t load ${label}.` ``` on failure. A kernel option `loadAnnouncement?` overrides them. FC is silent.
- **R47. Picked path.** A subscriber walks every selected path and loads the first unloaded lazy node on it. It runs again when that node resolves, so a deep path loads level by level, as FC (`FilterCascade.tsx:159-170`).
  - In `valueMode: 'leaf'` a value inside an unloaded subtree has no path to load. Its label falls back to the key.
  - Lazy levels with a deep picked value need `valueMode: 'path'` (FC's value is always a path). API.md says so. No `resolvePath` option.
- **R48. Parent row key** `__parent__:${branch}`, after FC's `PARENT_VALUE`. The kernel exports `parentKey(branch)`. The key never enters the tree index, `pathSearch`, `closedKey`'s leaves or `treeCheckedStates`.
  - Picking it stores the branch path and closes as a leaf does.
  - With `parentLabel`, a branch row only opens: `allowParentSelection` is ignored, as FC's `allowParentSelection: !parentLabel`.
  - Reopening on a picked branch highlights its parent row (FC: the Zag value ends with `PARENT_VALUE`). Task 1 rows P2 and P3 give which row is `data-state=checked`. Default: the parent row is checked and the branch row is not.
  - With `multiple`, the parent row toggles the branch path with R29's related-path rule. FC has no `multiple`.
- **R49. `searchThreshold` default: 8 when the collection is nested, 0 when it is flat.**
  - The spec says "default 8, as FC". DS Select, the flat oracle, has no threshold, so 8 on flat would hide the search in DS Select stories with fewer items.
  - The count is the unfiltered top level (FC `:231`). Below it, `SelectSearchInput` renders nothing.
- **R50. A nested `searchIn: 'all'` matches over the merged tree, inside the root.**
  - `useSelectSearch` cannot see loaded levels: it runs outside the root. So the nested hook only carries the query, mode, `filterFn` and `searchable`.
  - `SelectLevels` runs `pathSearch` over `api.tree()`, the merged tree, so it covers loaded levels only, as FC. This also closes parked B9: no eager per-filter tree.
  - Flat search and `'top'` keep filtering in the hook.
- **R51. Sections keep FC's ARIA:** `button[role=menuitemcheckbox]` inside the listbox popup, so the ported FC test (`getByRole('menuitemcheckbox')`) holds.
  - If `checkPattern` flags it, the task adds a named exemption and the API.md line. It does not change the role.
- **R52. A5: an untouched draft follows the controlled value.** When the committed value changes while a draft is open, the draft takes the new value if it still equals the value it started from. A user-edited draft is kept. There is no oracle.
- **R53. No pill trigger.** `FilterCascadeTrigger` and `FilterCascadeClear` (segments, tooltip, Backspace clear) are not in spec §2's 6a goals, so they stay a gap and the lab stories use `SelectButton`. The ported trigger-name test asserts the value text label (`Delta checkout`), not FC's pill name.

## Global Constraints

- **Branch, commits, stash, e2e, license, UI SDK clone, no new dependency, no Ark/Zag reachable, figma, stories:** exactly as the step-5 plan's Global Constraints (`docs/superpowers/plans/2026-11-26-behaviors-lab-step5-select.md`).
  - Commits use type `refactor|test|docs|build|chore`, never `feat` or `fix`.
  - The header is ≤ 100 characters.
  - The body ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Use `git add -f` under `docs/superpowers/`. Never run the repo's e2e suites.
- **`$SP`** = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad`. The UI SDK clone is `$SP/uisdk` at `220c1a0`. Re-clone it as the step-5 plan says if it is gone.
- **Ported file header:** `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` Each ported file also gets a line in `packages/behaviors/THIRD_PARTY_NOTICES.md`.
- **Parity:** nested behavior is checked against DS `FilterCascade`.
  - Do not copy a clear oracle bug. Name it in the story overview, in `lab/Select/API.md` and in the report. New ones here: R44, plus R45 as a placement difference.
- **Stories:**
  - Lab above, the FC story below (`FilterCascadeStories.<Name>`).
  - Overlays start closed.
  - No local wrapper components.
  - No inline arrow callbacks in JSX: named handlers before `return`, and module-level loaders and level render functions.
- **Not built:** the pill trigger (R53), content levels, Field and inputs (6b), virtualization, moving `FilterCascade` or its consumers onto the engine, and lazy children in the tree primitive.
- **Gates** (from the repo root). Each must exit 0:
  - `pnpm --filter @wallarm-org/behaviors exec rstest run`
  - `pnpm --filter @wallarm-org/behaviors typecheck`
  - `pnpm --filter @wallarm-org/behaviors build`
  - `pnpm --filter @wallarm-org/behaviors check:types`
  - `pnpm --filter @wallarm-org/behaviors compiler:audit`
  - `pnpm --filter @wallarm-org/design-system exec rstest run src/lab src/patternBaseline.test.tsx`. This includes the no-Ark gate `src/lab/noArk.test.ts`.
  - `pnpm --filter @wallarm-org/design-system typecheck`. Run it after the behaviors build.
  - `pnpm --filter @wallarm-org/design-system compiler:audit`, with 0 bailouts.
  - `pnpm exec biome check packages/behaviors packages/design-system/src/lab`. Read its full output.

## Review Focus

1. **A load that settles after unmount** writes nothing and warns nothing. One that settles after close is cached, and reopening shows it with no second call. Pinned in Task 4 (`unmount aborts a running load and ignores its result`; `a load finished while closed is shown on reopen without a second call`).
2. **ArrowRight on a loading branch with `parentLabel`** highlights a parent row that is in the page, and `aria-activedescendant` names a mounted element (R44). Pinned in Task 6 (`ArrowRight on a loading branch highlights its mounted parent row`).
3. **Parent keys never collide.**
   - There are no duplicate ids.
   - Search, the closed trigger's arrows and the multiple check states never see a parent row.
   - Picking one stores the branch path.
   - Pinned in Task 5 (`the parent row is outside search, closed keys and check states`).
4. **Search over lazy levels** matches loaded levels only. A level that loads while the query stays adds its matches. Pinned in Task 7 (`all-levels search covers loaded levels only, and grows as one loads`).
5. **A controlled value change during an open draft:** an untouched draft follows it, and an edited one is kept (R52). Pinned in Task 2 (`controlled value change re-seeds an untouched draft`; `an edited draft survives a controlled value change`).

---

### Task 1: Measure FilterCascade for the 6a features

**Files:** create `docs/superpowers/specs/2026-11-27-behaviors-lab-step6-measurements.md` and `$SP/cascade-probe-6a.cjs` (not committed).

- [ ] **Step 1:** check that `curl -sf http://localhost:6007/iframe.html` answers. If it does not, report NEEDS_CONTEXT; the controller starts `storybook:lab`.
- [ ] **Step 2:** probe headless with the repo's `playwright`. Story ids (from `Inputs/FilterCascade`):
  - `inputs-filtercascade--scope-filter`;
  - `--picked`;
  - `--parent-picked`;
  - `--load-error`;
  - `--disabled`.

  Open each through `iframe.html?id=…&viewMode=story`. Stories start closed.
- [ ] **Step 3:** record one row per item with its value and source (probe, or file:line in FC/Zag):
  - **Lazy (ScopeFilter):**
    - L1: when `loadChildren` is first called (hover, ArrowDown onto a branch, ArrowRight) and with which args;
    - L2: the skeleton: 3 rows, widths 64/48/56 %, row box and gap, `aria-busy` location, no text;
    - L3: where the highlight is during the load and after it resolves (ArrowRight path, with `parentLabel`);
    - L4: a second hover after resolve (no call);
    - L5: re-hovering a failed branch (call or not, R40);
    - L6: close during a load, then reopen (cached? called again?);
    - L7: a branch loaded `[]` (source: `lib.ts:128`, Zag `isBranchNode`).
  - **Picked:**
    - K1: `loadChildren` calls on mount, before any open;
    - K2: when the trigger names every segment;
    - K3: what is highlighted, and which levels are open, on reopen.
  - **Parent row (ParentPicked, ScopeFilter):**
    - P1: Enter and click on «Deployment level» (value, close, focus);
    - P2: on reopen, the highlighted row and the open levels;
    - P3: `data-state` and `aria-selected` on the branch row and on the parent row;
    - P4: the parent row while its level loads (hidden under the skeleton? the `aria-activedescendant` target);
    - P5: `data-parent`, and no description.
  - **LoadError:**
    - E1: the error row look (text, Button variant and size, paddings);
    - E2: is Retry reachable by Tab; does Enter on it reload;
    - E3: the highlight after Retry.
  - **Search:**
    - S1: the threshold (ScopeFilter has 9 top items, so the search shows; `Picked`'s single item has none);
    - S2: `'top'`, from source and the FC unit test. No story sets it. Mark it "source".
  - **Group labels:** G1: the «Deployments» / «Applications» label box, classes and computed style; whether it carries a role.
  - **Section:**
    - X1: the divider (`::before`), the row look, `role`, `aria-checked`, `data-state`;
    - X2: Tab from the search to the row; click, Enter and Space on it (stays open, no pick).
  - **Disabled:** D1: the trigger state, and that nothing opens.
- [ ] **Step 4:** commit `docs(behaviors): record FilterCascade lazy, parent row, search and section measurements` (`git add -f`).

### Task 2: Parked step-5 fixes

**Files:**
- `packages/behaviors/src/primitives/select/{selectPrimitive.ts,Select.tsx,Select.test.tsx}`;
- `packages/behaviors/src/primitives/menu/{menuPrimitive.ts,Menu.test.tsx}`;
- `packages/behaviors/src/testing/{patternPopups.ts,checkPattern.test.ts}`;
- `packages/design-system/src/lab/Select/{SelectLevels.tsx,Select.test.tsx}`;
- `packages/design-system/src/lab/testing/{lookParity.tsx,lookParity.test.tsx}`.

**Decisions** (parked.md row, then the fix):
- **A5 (R52):** the api remembers `seed`, the value the draft started from. When `value` changes while `draft !== null` and `samePaths(draft, seed)`, set `draft = value` and `seed = value`.
- **B2:**
  - Select `bindPositioner` and the menu at `menuPrimitive.ts:639` read `given = el.getAttribute('dir')` once at bind.
  - On every open they set `el.dir = given ?? (rtl() ? 'rtl' : 'ltr')`, and the menu's `direction(el)` likewise.
- **B4:** `VISUALLY_HIDDEN` moves into the `hidden-select` slot `attrs` as `style`; drop the `Object.assign`.
- **B5:** drop the `defaultPrevented` check in `onReset`, as Zag.
- **B6:** `checkCascade` levels are `[role=group]` elements that directly own a `treeitem` (`item.closest('[role=group]') === group`). The aria-level problem is raised only for those.
- **B7:** the `registerApply` cleanup writes only when `draft !== null`.
- **B8:** `HiddenSelect` keys its options by `` `${multiple}:${value}` ``, so `markSelected` runs again when `multiple` flips.
- **B1:** in `SelectLevels`, `header` and `footer` render **outside** the scoped `TestIdProvider`, under the Select root's test id.
- **B3:** `lookParity` waits one animation frame before `unmount()`, so Zag's deferred `whenNode` finds its node.

- [ ] **Step 1:** failing tests:
  - behaviors `Select.test.tsx`:
    - `controlled value change re-seeds an untouched draft` (Review Focus 5);
    - `an edited draft survives a controlled value change`;
    - `positioner dir follows the trigger on every open, and a given dir wins`;
    - `hidden select is visually hidden in server markup` (`renderToString` holds `position:absolute`);
    - `form reset restores the first value as Zag, whatever other listeners do`;
    - `unmounting the apply part while closed writes nothing` (a store subscriber is not called);
    - `toggling multiple keeps every selected option selected in the hidden select`.
  - `Menu.test.tsx`: `submenu positioner dir follows the trigger on every open`.
  - `checkPattern.test.ts`:
    - `checkCascade ignores a group that owns no treeitem`;
    - `checkCascade still flags a level group without aria-level`.
  - Lab `Select.test.tsx`: `a SelectLevels data-testid leaves header and footer under the Select's test id` (`{select}--search-input`).
  - `lookParity.test.tsx`: `look parity leaves no Zag dismissable warning` (spy `console.warn` over the lab DropdownMenu Basic parity).
- [ ] **Step 2:** implement, run the gates, and commit:
  - `refactor(behaviors): close the parked select and menu gaps from step 5`;
  - `test(behaviors): count only treeitem groups as cascade levels`;
  - `refactor(design-system): keep lab SelectLevels slots under the Select test id`;
  - `test(design-system): let Zag settle before look parity unmounts`.

### Task 3: Kernel lazy children helper (UI SDK port)

**Files:** create `packages/behaviors/src/behaviors/lazyChildren.ts` and `lazyChildren.test.ts`. Export from `src/index.ts`, and add a `THIRD_PARTY_NOTICES.md` line (from `components/tree/tree-api.ts`, `loadChildren` at lines 566-640).

**Interfaces:**
- Produces:
  ```ts
  export type LoadStatus = 'loading' | 'error' | 'ready';
  export interface LazyChildrenOptions<T> {
    load: (key: string, details: { signal: AbortSignal }) => T[] | Promise<T[]>;
    /** A status or a result changed. */
    onChange: (key: string, status: LoadStatus) => void;
  }
  export interface LazyChildren<T> {
    /** Starts a load unless `key` is loading, loaded or failed (R40); true when one started. */
    load(key: string): boolean;
    /** Re-runs a failed (or never asked) key. */
    retry(key: string): boolean;
    children(key: string): T[] | undefined;
    status(key: string): LoadStatus | undefined;
    /** Aborts every running load; their results are ignored (R41). */
    abort(): void;
  }
  export function createLazyChildren<T>(options: LazyChildrenOptions<T>): LazyChildren<T>;
  ```
- A sync return is ready at once. A sync throw or a rejection is `'error'`. An aborted result calls nothing.
- [ ] **Step 1:** tests:
  - `load calls once while in flight, then caches the result`;
  - `a sync result is ready without a loading step`;
  - `a rejection or a throw marks the key failed, and load does not retry it`;
  - `retry clears the failure and loads again`;
  - `abort passes an aborted signal and ignores a later resolve`;
  - `onChange reports loading, then ready or error, per key`.
- [ ] **Step 2:** implement, run the behaviors gates, and commit `refactor(behaviors): add a lazy children loader ported from UI SDK tree`.

### Task 4: `select` primitive: lazy levels

**Files:** `selectPrimitive.ts`, `selectLevels.ts`, `Select.tsx`, `Select.test.tsx`, `src/text/pathSearch.ts` (the `lazy` field), and `react/primitives.ts` (new export).

**Interfaces:**
- Consumes Task 3's `createLazyChildren` and `behaviors/announce.ts`.
- Produces:
  - `PathNode.lazy?: true` (R42).
  - `SelectOptions`:
    - `loadChildren?: (value: string, path: string[], details: { signal: AbortSignal }) => PathNode[] | Promise<PathNode[]>`;
    - `loadAnnouncement?: (status: 'loading' | 'error', label: string) => string`.

    Add both to the `options:` key list.
  - `SelectState`:
    - `loads: Record<string, 'loading' | 'error'>`;
    - `loaded: number`, a version that bumps on every resolve, so parts re-render.
  - `SelectInternals`:
    - `tree(): PathNode[]`, the merged tree;
    - `status(value: string): LoadStatus | undefined`;
    - `retry(value: string): void`;
    - `levels(…)` now yields `{ parent: string | null; items: PathNode[]; status: 'ready' | 'loading' | 'error' }`.
  - `selectLevels.ts`:
    - `graft(items: PathNode[], loaded: (value: string) => PathNode[] | undefined): PathNode[]`. A loaded `[]` turns the node into a leaf (R42).
    - `openLevels` opens a level for a highlighted lazy node, with its status.
  - `level` slot: `aria-busy="true"` while loading (R45), plus `data-loading` and `data-failed`. The `item` slot for a lazy branch gets `data-loading` and `data-failed`.
  - New slot `retry-trigger` (`button`, props `{ parent: string }`, `type=button`; a click calls `api.retry(parent)` unless `defaultPrevented`), exported as `SelectRetryTrigger`.
- Behavior:
  - Every reader of `options().items()` (`nodes()`, `levels`, the `state` init, the `sync` `keepPath`) reads the merged tree, memoized on (items array, `loaded`).
  - One `onConnect` subscriber on `highlighted`, `value` and `loaded` loads:
    - every lazy unloaded node on the open path (L1);
    - the first lazy unloaded node on each selected path (R47).
  - `isBranch` is true for a lazy unloaded node. `closedKey` skips it.
  - Disconnect calls `lazy.abort()` (R41). Announcements follow R46.
- [ ] **Step 1:** tests:
  - `highlighting a lazy branch loads it once with its root-first path`;
  - `its level renders with status loading and aria-busy, then its items`;
  - `ArrowRight on a loading branch keeps the highlight on it, and it stays after the load` (R43, L3);
  - `a failed level has status error; highlighting again does not reload; retry does` (L5);
  - `a branch loaded empty becomes a leaf that a click picks`;
  - `loads the levels of a picked path one by one, and leaves() names its leaf`;
  - `a load finished while closed is shown on reopen without a second call` (Review Focus 1);
  - `unmount aborts a running load and ignores its result` (Review Focus 1);
  - `announces loading and the failure politely` (via `setAnnouncer`);
  - `closed trigger arrows skip an unloaded branch`;
  - `checkPattern combobox with a loading level gives 0 problems`.
- [ ] **Step 2:** implement. Keep every existing test green, run the behaviors gates, and commit `refactor(behaviors): load select levels lazily with status, retry and announcements`.

### Task 5: `select` primitive: parent option row

**Files:** `selectPrimitive.ts`, `selectLevels.ts`, `Select.test.tsx`.

**Interfaces:**
- Produces:
  - `SelectOptions.parentLabel?: (branch: PathNode) => string`. While it is set, `allowParentSelection` is ignored (R48).
  - `export const parentKey = (branch: string) => \`__parent__:${branch}\``, and `isParentKey(key)`, exported from `src/index.ts`.
  - Level data gains `parentItem?: PathNode` (`{ value: parentKey(b), label }`), rendered before `items` in every branch level, loading and failed ones included (R44).
  - The `item` slot of a parent row gets `data-parent=""`.
- Behavior (R48):
  - `select(parentKey(b))` stores `pathOf(b)` (multiple: R29's related rule) and closes as a leaf.
  - `checked(parentKey(b))` is the branch's selected state. The branch row's own state follows Task 1 row P3.
  - `pathOf(parentKey(b)) = [...pathOf(b), parentKey(b)]`.
  - `enterLevel` highlights the parent row first.
  - The open-on-selected logic highlights `parentKey(b)` when the picked path ends at a branch.
  - Parent keys stay out of the index, `pathSearch`, `closedKey` and `createChecks`.
- [ ] **Step 1:** tests:
  - `with parentLabel every branch level starts with its parent row`;
  - `Enter on the parent row picks the branch path, closes, focuses the trigger` (P1);
  - `a branch row only opens while parentLabel is set, allowParentSelection or not`;
  - `reopening on a picked branch highlights its parent row` (P2);
  - `parent row and branch row check states as measured` (P3);
  - `the parent row is outside search, closed keys and check states` (Review Focus 3);
  - `ids stay unique with parent rows` (`checkPattern` 0 problems);
  - `multiple: the parent row toggles the branch path, dropping related ones`.
- [ ] **Step 2:** implement, run the behaviors gates, and commit `refactor(behaviors): add a parent option row to select levels`.

### Task 6: Lab: lazy levels and the parent row

**Files:** `lab/Select/{collection.ts,collection.test.ts,Select.tsx,SelectContext.ts,SelectLevels.tsx,Select.test.tsx,index.ts}`.

**Interfaces:**
- `createListCollection` options gain `hasChildren?: (item: T) => boolean`. `toNode` sets `lazy: true` when it holds and the item has no `children`.
  - `ListCollection.toNodes(items: T[]): PathNode[]` converts loaded items with the same accessors.
- Lab `Select` props:
  - `loadChildren?: (item: T, path: string[], details: { signal: AbortSignal }) => Promise<T[]>` (FC's, plus `signal`);
  - `parentLabel?: string | ((item: T) => string)`.

  `Select` wraps them for the kernel. On resolve it records the items in a `loaded: ReadonlyMap<string, T>` state, so `itemOf` finds loaded items. This closes parked B10, and `useSelectedItems` and the row icons work for loaded items.
- `SelectLevels`, per level `status`:
  - **`loading`:** the parent row (R44), then `<div data-slot='select-level-loading' data-testid='{scope}--level-loading' class='flex flex-col gap-1'>` with 3 rows `px-8 py-8 gap-8`. Each row is a DS `Skeleton` `16px×16px rounded=full` plus a `Skeleton` `width={64|48|56}% height=12px rounded=4` (FC `FilterCascadeLevel.tsx:107-124`; exact values from Task 1 L2).
  - **`error`:** the parent row, then `<div data-slot='select-level-error' class='flex items-center justify-between gap-8 py-2 pl-8 text-sm text-text-secondary'>Couldn’t load` and a `SelectRetryTrigger asChild` around a DS `Button variant='ghost' color='neutral' size='small'` reading `Retry` (test id `--retry`; Task 1 E1).
  - **Parent row:** a `LevelRow` with no description (P5).
- [ ] **Step 1:** port the FC tests into a `describe('FilterCascade parity: lazy levels and the parent row')` with an inline Scope fixture (FC test's `scopes` and `appsOf`), with no harness component:
  - `loads a level when its item is first highlighted, then lists it` (`--level-loading`, then `Bravo checkout`, called once);
  - `picks the deployment through its parent option, and an application as a path` (`valueMode='path'`: `['bravo']`, then `['charlie','api']`);
  - `loads the levels of a picked path to name it` (R53: value text `Delta checkout`);
  - `offers a retry when a level fails to load` (`Retry`, then `Echo api`);
  - `ArrowRight on a loading branch highlights its mounted parent row` (Review Focus 2: `aria-activedescendant` resolves to a connected element);
  - `the error row's Retry is a Tab stop and Enter reloads` (E2);
  - `checkPattern` with a loading level.
- [ ] **Step 2:** implement. Check that `Skeleton` passes `arkReach` (it imports only `cva`/`cn`). Run the DS gates and commit `refactor(design-system): load lab Select levels lazily, with a parent row`.

### Task 7: Lab search: `searchIn`, `searchThreshold`, lazy-aware

**Files:** `lab/Select/{useSelectSearch.ts,collection.ts,SelectLevels.tsx,SelectSearchInput.tsx,SelectContext.ts,Select.tsx,Select.test.tsx}`.

**Interfaces:**
- `UseSelectSearchOptions<T>` gains:
  - `searchIn?: 'all' | 'top'` (default `'all'`);
  - `searchThreshold?: number`. The default follows R49: 8 nested, 0 flat.
- `ListCollection.matches?` is replaced by `search?: { query: string; in: 'all' | 'top'; searchable: boolean; filterFn? }`. It is lab-internal; keep `matches` out of the public type.
- Nested `'all'` (R50): the hook returns the collection unchanged plus `search`. `SelectLevels` computes `pathSearch(api.tree(), query, { branches: true, match })` and draws the flat list, as today.
- Nested `'top'`: `collection.filter` over top-level strings. The levels still open beside the kept items, and group labels and the render function still apply.
- Nested detection: `node.children?.length || node.lazy`.
- **Empty:** a query with an empty top level (`'top'`) or no matches (`'all'`) shows the empty part, in both modes.
- `SelectSearchInput` renders `null` when `search.searchable === false`.
- [ ] **Step 1:** tests:
  - FC port `finds items at every depth and lists them with their path`. The Golf levels are loaded from the picked path first; the search list has no group labels.
  - FC port `narrows the top level only when asked, and says when nothing matches` (`searchIn='top'`: «cha» → Charlie only and «Deployments» stays; «zzz» → `No results`).
  - FC port `hands the keyboard from the search to the list` (`'top'`, ArrowDown → Charlie `data-highlighted`).
  - `all-levels search covers loaded levels only, and grows as one loads` (Review Focus 4).
  - `the search field is absent below the threshold: 8 nested, none flat` (R49; the flat `WithSearch` ports stay green).
- [ ] **Step 2:** implement, run the DS gates, and commit `refactor(design-system): add searchIn and searchThreshold to the lab Select search`.

### Task 8: Lab composable levels and group labels

**Files:** `lab/Select/{SelectLevels.tsx,SelectLevelParts.tsx (new),index.ts,Select.test.tsx}`.

**Interfaces** (FC names with the `Select` prefix; each part forwards `ref`, `className` and every attribute, with `data-slot` and test id):
- ```ts
  export interface SelectLevelData { parent: string | null; depth: number; items: PathNode[];
    parentItem?: PathNode; status: 'ready' | 'loading' | 'error' }
  SelectLevels: + children?: (level: SelectLevelData) => ReactNode; + empty?: ReactNode
  SelectLevelItems: { filter?: (node: PathNode) => boolean; children?: (node: PathNode) => ReactNode }
  SelectLevelItem: HTMLAttributes<HTMLDivElement> & TestableProps & { node: PathNode; ref?: Ref<HTMLDivElement> }
  SelectLevelParentItem: Omit<SelectLevelItemProps, 'node'>
  SelectLevelGroupLabel: HTMLAttributes<HTMLDivElement> & TestableProps   // dropdownMenuLabelVariants({ inset: false }), data-slot select-level-group-label, --group-label
  SelectLevelEmpty: HTMLAttributes<HTMLDivElement> & TestableProps        // "No results", px-8 py-10 text-center text-sm text-text-secondary, --empty
  ```
- `SelectLevelItem` is today's `LevelRow`, exported. The consumer's attributes go onto the `SelectItem` `div` (`treeitem` or `option`). This closes parked A4: the rows are open targets.
- A level context gives the parts their `SelectLevelData`.
- The search list ignores `children`, as FC's `isSearchList`.
- The loading and error bodies (Task 6) replace only the item rows; the parent row stays (R44).
- Group labels carry no role (Task 1 G1). With B6 done, `checkCascade` ignores them.
- [ ] **Step 1:** tests:
  - `a level render function lays out group labels and filtered items` («Deployments» over the deployments, «Applications» after the parent row);
  - `SelectLevelItem puts consumer attributes on the row` (`data-analytics-id`, `aria-describedby`, `ref`);
  - `a custom empty replaces No results`;
  - `the search list ignores the render function`;
  - `checkPattern with group labels gives 0 problems`;
  - `lookParity` of a ScopeFilter-shaped open level against FC: group label, parent row and item rows.
- [ ] **Step 2:** implement, run the DS gates, and commit `refactor(design-system): compose lab Select levels with rows, group labels and empty`.

### Task 9: Lab sections and checkbox items

**Files:** `lab/Select/{SelectSection.tsx (new),index.ts,Select.test.tsx}`.

**Interfaces** (FC `FilterCascadeSection.tsx` copies; recipes from Ark-free `DropdownMenu/classes` and `icons`):
- `SelectSection`: `HTMLAttributes<HTMLDivElement> & TestableProps`. It renders `div role=group data-slot=select-section`, test id `--section`, with classes `flex flex-col gap-1 before:mx-8 before:my-4 before:h-px before:bg-border-primary`.
- `SelectCheckboxItem`: `Omit<ButtonHTMLAttributes, 'onChange'> & TestableProps & { checked: boolean; onCheckedChange?: (checked: boolean) => void; icon?: ReactNode }`.
  - It renders `button type=button role=menuitemcheckbox aria-checked data-state=checked|unchecked data-slot=select-checkbox-item`, test id `--checkbox-item`, with FC's classes and indicator.
  - A click toggles unless `defaultPrevented`. It never picks and never closes; the kernel's `isPressable` already lets Enter and Space through.
- They are placed through `SelectLevels footer`.
- [ ] **Step 1:** tests:
  - FC port `toggles a row without picking or closing` (`aria-checked=true`, trigger `aria-expanded=true`, value unchanged);
  - `Tab from the search reaches the checkbox item` (X2);
  - `Enter and Space toggle it and keep the highlight`;
  - `consumer attributes land on the checkbox button`;
  - `checkPattern` on the open popup. Apply R51 if it flags the role.
- [ ] **Step 2:** implement, run the DS gates, and commit `refactor(design-system): add sections with checkbox items to the lab Select`.

### Task 10: Stories and the parity probe

**Files:** `lab/Select/Select.stories.tsx` (and `lab/primitives/Select.stories.tsx` when a kernel part story needs `loadChildren`), plus `$SP/select-parity-6a.cjs` (not committed).

- [ ] **Step 1:** stories, each with the lab above and the FC story below (`FilterCascadeStories.X`):
  - **`ScopeFilter`:**
    - lazy applications through a module-level `loadApplications` (400 ms, as FC's);
    - `parentLabel='Deployment level'`, `valueMode='path'`;
    - `SelectSearchInput` in `header`;
    - a module-level `renderScopeLevel` for group labels;
    - a `SelectSection` toggle in `footer`, with a `useState` setter passed straight to `onCheckedChange`.
  - **`Picked`:** `defaultValue={['eu1','checkout']}` and a module-level resolver.
  - **`ParentPicked`:** `defaultValue={['staging-us']}`.
  - **`LoadError`:** a module-level rejecting loader.
  - **`NestedDisabled`:** beside FC `Disabled`. `Disabled` is already the flat story.

  Every story starts closed. Use the FC fixtures copied at module scope, with no local components (the FC `ScopeMenu` is inlined). Then update the overview `DESCRIPTION`: remove the closed gaps, add R44, R45 and R53, and keep the rest.
- [ ] **Step 2:** probe lab against FC on those five pairs, with the rows of Task 1:
  - lazy L1–L6;
  - Picked K1–K3;
  - parent P1–P5;
  - LoadError E1–E3;
  - search S1;
  - group label G1 (look);
  - section X1–X2;
  - Disabled D1;
  - plus keys, pointer, focus, `data-state` and `aria-activedescendant` on each.

  Report a ✓/✗ table. Fix every ✗ that is not a named oracle bug (R44, R45) or a gap (R53).
- [ ] **Step 3:** run all gates and commit `docs(design-system): show lab Select lazy, parent row and section stories beside FilterCascade`.

### Task 11: Docs

**Files:** `lab/Select/API.md`, `lab/README.md`, `packages/behaviors/THIRD_PARTY_NOTICES.md` (check Task 3's line).

- [ ] **Step 1:** `API.md`:
  - props `loadChildren`, `parentLabel`, collection `hasChildren`, and `useSelectSearch` `searchIn` and `searchThreshold` (R49);
  - the parts from Tasks 6, 8 and 9;
  - the load model (R39–R43, R47: path mode for deep lazy values);
  - ARIA: `aria-busy` on the level (R45), and the section role (R51);
  - "FilterCascade bugs not copied": R44;
  - delete the closed-target paragraph about the rows (A4), the B1 test-id clause and the A5 "not re-seeded" note;
  - Migration rows from FC props (`loadChildren`, `parentLabel`, `searchIn`, `searchThreshold`, `FilterCascadeLevels`/`Items`/`ParentItem`/`GroupLabel`/`Section`/`CheckboxItem` → lab names).
- [ ] **Step 2:** `README.md`:
  - the Select row and section: the probe counts from Task 10;
  - the "Not probed" line drops lazy levels and the parent row;
  - the Deferred line keeps only the pill trigger, content levels (6b), the lab Field (6b), virtualization and moving FilterCascade;
  - duplicates-table rows for the copied skeleton, error, group-label and section recipes (target: an Ark-free `FilterCascade/classes.ts`).
- [ ] **Step 3:** run the gates and `pnpm exec biome check`, then commit `docs(design-system): document lab Select lazy levels, parent row, search modes and sections`.
