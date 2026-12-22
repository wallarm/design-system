# Table twin on behaviors

Date: 2026-12-22; revised after independent review. Implementation baseline is the coordinator's
rebased `ispashkov/feat-behaviors`, including main's #597, #607 and #609. Research verified
runtime contracts at `fba61751fd403d4f9e50423090e22104c2f36ec9` and the post-#609 stories/gates at
`origin/main = 23734f1ec03d214dea47acbe6f3d216bd293e2d1`. Implementers branch from the final
integrated behaviors tip supplied by the coordinator, verify that main revision is an ancestor,
and record the final SHA before T1. Do not start from the old `17fa108e0` or these spec commits.
The spec-writing branch deliberately remains unmoved; the coordinator transplants these docs.
This replaces the Table portion of `docs/superpowers/plans/2026-12-09-behaviors-table-charts-roadmap.md`.
The parallel Charts contract is `2026-12-22-behaviors-charts-twins-design.md` in this directory.
Paths below are repository-relative; `DS` means `packages/design-system/src/components/Table`,
`Twin` means `packages/design-system/src/lab/components/Table`, `Lab` means
`packages/design-system/src/lab`, and `B` means `packages/behaviors`.

## Outcome and boundaries

Implement the complete DS Table API and appearance using TanStack Table 9.2.4 for the data
model and behaviors for interaction. Keep production DS files unchanged. Remove every runtime
and type dependency of the twin on Ark, Zag, dnd-kit and TanStack Virtual. Keep sorting,
grouping, expansion, pinning, sizing, visibility and selection in TanStack; do not create a
second row model. This is a local lab implementation, excluded from the published DS build.

Table and Charts run in separate sessions and worktrees. Table owns the Table twin,
discovery/pairing changes when its root index appears, existing EditableCell integration,
the DataTable recipe rebuild, reorder extensions and grid spans.
Charts owns all ten chart folders, the chart primitive, chart docs and chart scenarios. Neither
session edits production DS, the other session's component tree, or the other's behavior code.

Decisions already settled:

- `keyboardNavigation?: 'grid'` is absent/off by default. Range copy is enabled only by
  `keyboardNavigation='grid'` together with `rangeSelection={true}`; it never changes default Tab behavior.
- Row actions remain `meta.renderMenuAction` in the master cell. Never add an actions column.
- Rebuild `Recipes/DataTable` as a composition over this twin; there must be one implementation.
- In T1, rename lab EditableCell to TableCellEditable, exporting TableCellEditableText/Select
  and their matching Props types. DS paths/names stay unchanged until the production swap.
  New editor wrappers follow TableCellEditable<Editor>; this rename changes no behavior.
- **Default, the user may override:** JSX/display-cell text uses `meta.agentText(row)`.
- **Default, the user may override:** agents reveal a row, then open its ordinary menu and press
  an item. No `runRowAction` shortcut and no bypass of confirmation marks.
- **Default, the user may override:** keyboard column resizing ships as an additive capability.

Non-goals: server fetch orchestration, new filters in headers, default spreadsheet editing,
replacement of TanStack, production swap, publishing, changing chart primitives, or adding
generic primitives for concepts the DS does not render. No Figma URLs. No new runtime dependency.

Definition of done: all oracle tests listed below pass, every DS Table story has a matching
lab-above-DS story, all DS e2e scenarios are covered by same-title unit scenarios or registered
browser scenarios, look parity and analytics tests pass, full lab gates and local `lab:a11y`
are green, Table leaves the coverage exclusion, and DataTable uses the twin. Agents can read
unmounted loaded rows, sort/select/expand/show columns and reveal editors/menus without DOM
scraping. API/docs and migration rows ship with the behavior. `size:twins` reports the complete
Table twin smaller than DS; do not claim success merely because that reporting command exits 0.

## Required reading and verified inventory

Read root `CLAUDE.md`, `B/CLAUDE.md`, lab `README.md`, `API_CONVENTIONS.md`, `DOCS.md`,
`MIGRATION.md`, `.claude/rules/{coding-standards,component-development,metrics,test-id,e2e}.md`,
`docs/test-id-pattern.md`, `docs/metrics/contract.md`, `DS/TABLE_DESIGN.md`,
`DS/ANALYTICS_GAPS.md`, `DS/types.ts` and `DS/index.ts` before editing.
User-required DS oracle compatibility takes precedence over general lab API reshaping: retain
legacy Table callback arguments exactly, including one-argument TanStack updaters. New APIs use
the lab conventions. Do not append a second argument to legacy callbacks: existing tests assert
exact calls, including visibility, settings-open and row-reorder callbacks.

| DS feature / source | Existing behaviors or lab source | Verified status / work |
| --- | --- | --- |
| `Table.tsx`, `TableHead.tsx`, `TableInner/*`, `classes.ts` | `lab/components/ScrollArea` | Exists; wire container and window variants, sticky header and synchronized horizontal header scroll. |
| `lib/dsTableFeatures.ts`, `TableContext/TableProvider.tsx` | TanStack 9.2.4 | Exists; preserve feature activation by state/callback props, manual sorting and initial state. |
| `lib/tableReactivity.ts`, `lib/ConsumerRender.ts` | `useSyncExternalStore`, `withTableState` | Redraw context-dependent reads; preserve callback fibers. No `useRenderEveryTime.ts` exists now. |
| `lib/createSelectionColumn.tsx`, `TableActionBar/*` | `B/src/collections/selectionModel.ts` (`createKeySelection`), lab Checkbox, `autoPosition`, `pushLayer` | Exists; recipe proves Shift ranges and bottom-viewport action bar. Add full DS selection semantics. |
| `TableLoadingState.tsx`, `TableEmptyState.tsx` | DS Skeleton and lab EmptyState | Exists; preserve both loading edges and no implicit empty template. |
| `TableResizeHandler.tsx` | `B/src/behaviors/moving-and-resizing/sizeHandle.ts` | Exists: pointer, arrows, Home/End, min/max, default 10 px step; no Shift multiplier currently. Table uses existing step 10. |
| `TableColumnMenu/*`, `TableSettingsMenu/*`, `TableScrollHandler.tsx` | lab DropdownMenu, Switch, SearchInput, Button, Tooltip | Exists; wire pin/move/sort/hide, grouped lists, deferred visibility, reset and horizontal overflow. |
| Header, row and settings-list DnD | `B/src/behaviors/drag-and-drop/{reorder,autoScroll}.ts` | Gap: `disabled` prevents pickup only; no `locked`, `canDrop` or virtual target resolver. All three DS DnD contexts already support keyboard. |
| `TableBody/TableBodyVirtualized*.tsx` | `B/src/behaviors/lists/virtualizer.ts`, `B/src/react/useVirtualizer.ts` | Exists; supports element/window scrollers, measurement, scroll margins and `scrollToIndex`; no `scrollToItem` API. |
| `hooks/infiniteScroll/*`, `TableImperativeBridge.tsx` | `B/src/behaviors/lists/loadMore.ts`, virtualizer `prepend()` | Exists; preserve initial-anchor arming, both edges, replacement reset and imperative boolean contract. |
| Group/full-width/sub/expanded rows, `StickyGroupParent.tsx` | TanStack, `hooks/useStickyGroupParent.ts` | Exists as DS logic; adapt context and scrolling, never import old virtualizer types. |
| `TableMasterCellActions.tsx`, `onMasterCellClick`, `activeRowId` | lab DropdownMenu | Exists; use master cell, preserve child event isolation and consumer callbacks. |
| `EditableCell/*` | Existing `lab/components/Table/EditableCell/*` → T1 `lab/components/Table/TableCellEditable/*` | Already implemented, including oracle/scenarios/API. Move and rename to TableCellEditableText/Select; preserve behavior and DS test IDs. |
| Optional grid and copy | `B/src/behaviors/focus-and-keys/gridFocus.ts`, `selection/cellRange.ts`, RuleTable recipe | Exists with per-cell DOM focus; span normalization is new. No default grid semantics in DS. |
| Announcements and agents | `platform/announce.ts`, `kernel/definePrimitive.ts`, `agent/agent.ts` | Infrastructure exists; Table adapter and labels are new. |
| Find in page | virtualizer `findable` | Existing foundation, not a DS Table prop. Defer a public Table option; it is not necessary for parity or agent queries. |

The DataTable recipe is at `lab/Recipes/DataTable/DataTable.tsx`, not a twin. It still opts out
with `'use no memo'`, contains multiple components and owns a second TanStack instance. Its
example proves page-scroller/prepend composition, not the complete DS virtualization contract.
`noArk.test.ts` follows transitive DS imports and bars date libraries as well as Ark/Zag/Virtual;
it does not itself enforce the dnd-kit ban. Add `Twin/Table.dependencies.test.ts`: enumerate
every .ts/.tsx under Twin except tests,
stories and test fixtures; walk all these entries through
`packages/design-system/src/testUtils/arkReach.ts`. Pass the combined Ark/Zag/TanStack-Virtual/
dnd-kit pattern as `forbiddenAll` (third argument), unioned with DATE_LIBS, so type-only edges
are checked too; the second `forbidden` argument alone misses them. Generated DS story halves
may retain DS `arrayMove` and DS mock imports exactly as the post-#609 oracle does; lab halves
and implementation never use dnd-kit. Do not add story gate ALLOWED/SHARED_ALLOWED entries.

## Public API and internal contract

At T7, `Twin/index.ts` must expose the DS API with the explicit editable-cell naming exception
below. Add working exports with their owning milestone; no placeholder exports or DS-backed
stubs. T1 exports its core and the renamed editable-cell API immediately, without old-name
compatibility exports. Test-only aliases preserve the DS oracle. The final export manifest is:

- `Table`, `TableActionBar`, `TableActionBarSelection`, `TableEmptyState`, `TableSortTrigger`.
- `TableColumnMenu`, `TableColumnMenuSortItem`, `TableColumnMenuPinItem`,
  `TableColumnMenuHideItem`, `TableColumnMenuMoveLeftItem`, `TableColumnMenuMoveRightItem`.
- `TableSettingsMenu`, `TableSettingsMenuItem`, `TableSettingsMenuSearch`, `TableSettingsMenuReset`.
- `TableScrollHandler`, `TableScrollHandlerLeft`, `TableScrollHandlerRight`.
- `TableCellEditableText`, `TableCellEditableSelect`, `TableCellEditableTextProps`,
  `TableCellEditableSelectProps`, `EDITABLE_CELL_COLUMN_META`, `editableCellVariants`.
- `BulkBarSummary`, `BulkBarSummaryCount`, `BulkBarSummarySelectAll`,
  `BulkBarSummarySeparator`, `BulkBarSummaryClear` and their currently exported types.
- `createTableColumnHelper`, `TableColumnHelper`, `DSTableFeatures`; `TableProps`, `TableHandle`,
  `TableScrollToRowOptions`, `TableVirtualized`, `TableColumnDef`, `TableAccessorColumnDef`,
  `TableDisplayColumnDef`, `TableColumnBase`, `TableColumnMeta`, `TableColumnGroup`,
  `TableCellContext`, `TableRow`, `TableRowReorderEvent`, `TableSortingState`,
  `TableRowSelectionState`, `TableColumnSizingState`, `TableColumnPinningState`,
  `TableGroupingState`, `TableExpandedState`, `TableVisibilityState`, `TableOnChangeFn`, `TableUpdater`.

Retain every existing prop and default from `DS/types.ts`: data/columns/getRowId, loading and
skeletons, stretch, label/ref/children; sorting/manualSorting; selection/select-all; sizing;
pinning/order; grouping/getSubRows/showEmptyGroups/groupRowSpan/groupExpandColumn; expansion;
visibility/default order/default visibility/columnGroups/deferred settings; master activation;
virtualized/estimateRowHeight/overscan; both scroll edges and thresholds/initialScrollToRowId.
`TableHandle.scrollToRow(id, {align, behavior}?)` stays boolean, never loads a page and never
claims success before a virtualizer exists. Public pinning stays `{left?, right?}` even though
TanStack internally uses start/end. Keep DS defaults (40 px estimate, overscan 6, thresholds
200 px, 12 skeleton rows, stretch true). Do not invent enable flags.

Add only these Table surface fields:

```ts
// Added to the local TableProps<T>; original Table props remain unchanged.
keyboardNavigation?: 'grid';
rangeSelection?: boolean; // ignored unless keyboardNavigation === 'grid'
// Added to local TableColumnMeta<T> and the matching TanStack ColumnMeta augmentation.
agentText?: (row: TableRow<T>) => string;
agentLabel?: string; // accessible column name when header is a function/JSX
```

Use a local `types.ts` for augmented column definitions/helper return types; retain structural
assignability of existing DS definitions. Re-export unchanged DS types by direct file only when
their entire transitive closure passes the dependency gates. Avoid widening props to `any`.

Context is private: `TableContext/TableContext.ts`, `types.ts`, `useTableContext.ts`,
`TableProvider.tsx` own the TanStack `ReactTable<DSTableFeatures,T>`, all DS derived flags and
slot overrides, root/header/tbody refs, selection anchor, active row and master column, plus
the behaviors virtualizer adapter, drag draft and optional grid controller. Replace all DS
virtualizer/dnd types with local structural contracts. Keep one authoritative table store; reactive consumers subscribe through the shared hook.

Split `lib/tableReactivity.ts` into `lib/useTableValue.ts`, `lib/withTableState.ts` and
`lib/useColumnPinning.ts` (a compatibility barrel may retain the old name for test imports).
Use `useSyncExternalStore` without hand-written `useCallback`; React Compiler handles it.
Never read mutable stable TanStack getters unguarded in compiled render. `withTableState`
receives `table.state`. Render cells through `flexRender`; render function headers, menu actions,
expanded/group content through the direct-file DS `ConsumerRender` or an equivalent local file,
with `rev={table.state}`. Do not inline-call hooks-bearing callbacks. `renderFullWidthRow`
alone remains a hook-free callback under `withTableState`. Header override registration must
not move/remount the consumer header or flash two triggers. No file-level compiler opt-out.

Reuse DS `classes.ts`, individual `primitives/{Th,THead,TBody,Td,Tr}.tsx`,
`lib/{dsTableFeatures,getRowKey,isGroupRow,isLastPinnedLeft,ConsumerRender,detectDataChange,scrollRoot}.ts`
and BulkBar leaf files only after checking their closure. Do not import DS `lib/index.ts`,
`TableContext`, or any component whose internals import a DS interactive twin dependency.

### Ready-to-paste migration section

Append the following section to lab `MIGRATION.md`; these are additive/report-only
differences, not permission to modify production DS or manufacture consumer counts.

## table-api (Table)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `table-api` T1 | Pointer-only resize → focusable separator with arrows/Home/End and value ARIA | report only; no prop change | not surveyed; additive |
| `table-api` T2 | Native table Tab order → unchanged by default; opt-in `keyboardNavigation='grid'` adds cell arrows and `rangeSelection` adds Shift ranges and TSV copy | none; opt-in | new API |
| `table-api` T3 | Expand controls without complete relationships → `aria-expanded` and `aria-controls`; selection/sort/expand changes announced once | report accessibility differences | not surveyed |
| `table-api` T4 | dnd-kit drag internals → behaviors reorder; keyboard parity retained, activation/preview/drop animation may differ | report custom DOM selectors and timing assertions | not surveyed |
| `table-api` T5 | No Table agent surface → bounded model-backed summary/items and label-based actions; JSX text via `meta.agentText`, column names via `meta.agentLabel` | none; additive | new API |
| `table-api` T6 | Ark action-bar/menu positioning markup → lab layers and presence; Table props and legacy callback arguments stay unchanged | report Ark-specific selectors | not surveyed |
| `table-api` T7 | Lab folder `Table/EditableCell` → `Table/TableCellEditable`; `EditableTextCell` / `EditableSelectCell` and their Props types → `TableCellEditableText` / `TableCellEditableSelect` and matching Props; `data-slot` `editable-text-cell` / `editable-select-cell` → `table-cell-editable-text` / `table-cell-editable-select`; behavior, classes and test IDs unchanged | at DS swap rename import/export specifiers, JSX identifiers, Props references and direct subpaths; report slot-selector string literals; no behavior migration | not surveyed |

Put these same differences in `Twin/API.md`. Record DataTable's selectColumn removal and
composition change only in `Lab/Recipes/DataTable/API.md`: it is not a DS break and gets no
DS migrator entry. Retain `editable-cell-api` #4 (the existing popup-markup difference), but
replace its now-false "same data-slot" statement with a link to `table-api` T7; the rename
belongs only to table-api. Date/time InlineEdit editors already exist and can be composed in
cell renderers. If T6 introduces editor-cell wrappers, use `TableCellEditableDate` /
`TableCellEditableTime` and matching Props/file names under TableCellEditable, never
EditableDateCell/EditableTimeCell. This naming rule does not itself require new editor behavior.

## Foundation changes and integration

Table owns `B/src/behaviors/drag-and-drop/reorder.ts` and `reorder.test.ts`:

```ts
// Add to ReorderOptions<State, Props>; retain disabled's existing meaning.
locked?: (key: string) => boolean;
canDrop?: (key: string, overKey: string) => boolean;
// Resolve virtual rows against the logical list, even if the target is not mounted.
targetAtPoint?: (point: { x: number; y: number }, key: string) => string | null;
```

Locked keys cannot be picked up, grouped into a drag or targeted, and their indices in every
draft/commit remain fixed. Reorder only the unlocked slots and merge locked keys back at their
original indices. `canDrop` is evaluated for each moving group member against the candidate;
false leaves the last valid draft unchanged. Keys/Home/End skip invalid targets in the intended
direction. Pointer resolver returning null means no candidate, not index zero. Unknown/stale
keys are rejected. Cancel restores the original order; controlled refusal restores the owner's
order. Revalidate on each move and commit, including locks/groups changing mid-drag.

`targetAtPoint` uses viewport coordinates, is optional and leaves existing DOM collision behavior
unchanged. Table maps y through scroller offset, scroll margin, measured virtual items and
logical row order; create `Twin/lib/rowDropTarget.ts` with pure boundary tests. Autoscroll must
re-evaluate the target while the pointer is stationary. No layout scan across 50,000 rows.
Header/settings order excludes master/system/pinned columns; row drops are same-parent only,
with group/banner/`getRowCanDrag=false` keys locked. Settings Escape first cancels drag; a second
Escape closes the menu. Consume Escape only when a drag actually canceled.

Table also owns `B/src/behaviors/focus-and-keys/gridFocus.ts` and `gridFocus.test.tsx`:

```ts
// Add to GridFocusOptions<State>.
span?: (cell: GridCell) => { row: number; col: number; cols: number } | null;
```

Normalize covered coordinates to the anchor before focus, tabIndex, bind and reveal. Validate
positive in-bounds horizontal spans, with no overlaps. Horizontal movement exits past the
span's edge; vertical movement retains the preferred logical column so crossing a full-width
row does not permanently reset it to zero. No row-spanning cells in this API. Headers, full
group rows, full-width banners and expanded-detail rows share one logical display-row map in
`Twin/lib/tableGridRows.ts`; utility cells before data colspans keep their own coordinates.
Skeletons/spacers are excluded. Test span boundaries, disabled anchors, reverse direction,
virtual reveal, controlled updates and removal of the focused row.

Both are layer 1, React-free; no new primitive or runtime dependency is needed for either.
Existing doc pages `reorder` (group `drag-and-drop`) and `gridFocus` (group `focus-and-keys`)
gain TSDoc, compiled examples and tests. Keep port headers and `THIRD_PARTY_NOTICES.md` at their
existing provenance; these are local extensions, not a new upstream sync. Budget growth affects
root/react and consumers such as SortableList/Tree/Canvas: record actual gzip deltas, use
`size --update` only for explained intentional growth, preserve unrelated per-export closure.
Charts does not edit these files or need the new span option.

Prepend compensation has exactly one owner: call virtualizer.prepend() before a known
previous-page insertion and let its measured anchor adjustment handle row offsets. Adapt the
DS prepend hook to compensate only external start-loader height/non-virtual scrolling, never
apply the virtual row delta twice. Preserve the DS isLoadingPrevious guard: a filter expansion
that happens to look like a prepend must not move the viewport. The compatibility adapter
exposes the structural measurement views used by the hook oracles; tests do not justify
retaining a second virtualizer.

The Table agent primitive is lab-local `Twin/tablePrimitive.ts`, built with `definePrimitive`.
Its model option is a structural adapter (`read`, `rows`, setters, `reveal`) provided by
`Twin/lib/tableAgentModel.ts`. It holds focus/range/drag state and a model revision, not copies
of TanStack sorting/selection. Root binding and model subscription register/update it once.
It must not export a TanStack-dependent primitive from behaviors. Announce through `B/src/behaviors/platform/announce.ts`'s public
`announce` export; retain the ambient source provenance established by the bridge for adapters, retaining
legacy callback arity. Import the public `withSource` helper for deferred work; do not reach
kernel source files by relative import from the lab (`layers.test.ts` forbids that). Existing
bridge `wds:agent-action` is the agent analytics event. Do not
pretend legacy callbacks gained `details.source`; new changes are observed through bridge
results/summary and event provenance, with controlled-refusal tests.

## Agent contract

Use `AgentSurface` in `B/src/kernel/types.ts`, not a new bridge protocol. Snapshot already adds
`ref`, `component`, `label`, `actions` and testId. Table `agent.read` adds:

```ts
{
  rowCount: number, // current flattened, expanded, client-filtered/sorted loaded model
  loadedRowCount: number,
  sorting: { column: string, direction: 'ascending' | 'descending' }[],
  selected: number, expanded: number,
  columns: { label: string, visible: boolean, pinned: 'left' | 'right' | null }[],
  window: { mode: 'loaded', first: string | null, last: string | null }
}
```

No rows array in summary. `items(api)` returns `{value: row.id, label: string}[]` for every
current model row, including unmounted rows. Label is master text plus named text cells,
for example `10.0.4.1 — Hits: 1204; Country: Georgia`. Use strings/numbers/booleans from
accessors; null is empty, objects/JSX are not stringified. `meta.agentText(row)` wins.
Missing display text is reported as unavailable in structured reads. Column name resolves
`agentLabel`, string header, then column id as a documented fallback. Duplicate row labels get
a stable human-readable ` (row <id>)` suffix in both UI accessible names and items.

Bridge snapshot caps components at 100, not rows. `query({within, text, from})` returns at most
50 item labels plus `more`; there is no query `offset` or configurable `limit`, and arbitrary
cell fields are discarded by item normalization. Therefore add read-only action
`readRows({text?: string, from?: number, limit?: number})` (default/max 50) returning
`{rows: [{label, cells: Record<string,string|null>}], from, more}`. Query searches all labels;
readRows applies the same filtering/order before paging. No network fetch, no infinite scan
across unloaded server data. Build text once per model revision, not once per rendered cell.

Actions accept labels, never require opaque ids. Resolve exact names before mutation; missing
or ambiguous names fail without partial writes. Validate every array/boolean/direction and cap
read arguments. Use `sortBy`, `selectRows`, `expandRow` and `showColumn`, not label-first
`set*` names: the bridge interprets /^set[A-Z]/ as a goal whose key comes from the action
name and whose value is args[0], then compares a store key or get<Key> getter. A row label is
not an expanded-state value. Keep the public TanStack callback names unchanged; only new
agent adapters use these verbs. Each action must resolve/validate labels, apply the operation,
then verify its semantic postcondition against the latest model after the owner's render.
Return true for an already-satisfied request without firing callbacks; throw on rejection.
Add createAgent().act tests for success, idempotence and controlled refusal of every action,
including expandRow(label,false), showColumn(label,false) and multi-sort objects. Check the
reported result/error and callback counts, not just the resulting DOM. For asynchronous
postcondition waits, expose internal store pending:boolean and error:unknown: clear error and
set pending before starting, settle both on success/refusal/cancellation. Reuse runAction from
behaviors/core/action through the public export. agent.ts waits on store.pending, not an arbitrary
returned Promise; without this it can finish before refusal is detected. Bound owner acceptance
to 1 second, cancel on unmount, and test a delayed rejection through act. Do not edit agent.ts.
For disabled features, throw a clear unavailable/refused error when the feature is disabled or a
controlled owner rejects it (a truthy error object would look successful to the bridge).
`AgentSurface.actions` is a static map at this revision: publish a `capabilities` object in
the summary for enabled sorting/selection/expansion/visibility, and reject disabled operations.
Do not claim action names dynamically disappear without adding a new bridge feature.

| Action | Arguments / effect |
| --- | --- |
| `sortBy` | `Array<{column: string, direction: 'ascending' or 'descending'}>` as one array argument; empty array clears; all columns must allow sorting. |
| `selectRows` | `rowLabels: string[]`; replace selection among loaded selectable rows through the existing updater callback. |
| `selectAll` | `on: boolean`; follow DS select-all semantics, never select unloaded server rows. |
| `expandRow` | `rowLabel: string, on: boolean`; reject rows without expansion. |
| `showColumn` | `columnLabel: string, on: boolean`; reject hiding master/system/enableHiding=false columns. |
| `revealRow` | `rowLabel: string`; scroll, await mounted master cell, focus it; finite wait and cancellation on unmount, no implicit pagination. |
| `readRows` | bounded options object above; read-only. |

Example session using `createAgent` from `@wallarm-org/behaviors/agent`:

```ts
const agent = createAgent();
await agent.snapshot(); // table label "Attack sources"
await agent.query({ within: 'Attack sources', text: '10.0.4.1' });
await agent.act({ steps: [
  { ref: 'Attack sources', action: 'sortBy', args: [[{ column: 'Hits', direction: 'descending' }]] },
  { ref: 'Attack sources', action: 'readRows', args: [{ from: 0, limit: 20 }] },
] });
// Use the exact row label from the returned items/readRows, then inspect appeared menu controls.
await agent.act({ steps: [{ ref: 'Attack sources', action: 'revealRow', args: ['10.0.4.1 — Hits: 1204; Country: Georgia'] }] });
await agent.snapshot();
// Open the reported menu trigger, then press its reported item label via the normal menu bridge.
```

Editable cells retain their InlineEdit/Select registration, named `<column>, <row label>`;
bulk action buttons, filters and pagination remain separate components. Destructive menu items
keep application `data-agent-confirm`/`data-agent-human` marks. Test refusal, duplicate labels,
hidden/disabled columns, controlled changes, unmounted rows, 50k rows, empty model and cleanup.
Do not exempt all Table stories from `tests/agentView.test.tsx`; a narrowly justified drag-only
case may follow existing SortableList precedent.

## Accessibility, analytics and browser proof

Default is a native table, with native header/cell semantics, sort `aria-sort` on the header,
row selection state, and ordinary tab stops on controls. Do not assign grid roles by default.
With grid mode: table `role=grid`, row/column counts and logical 1-based row/column indices,
header `columnheader`, cell `gridcell`, one roving cell tab stop. Arrows move cells; Home/End
move across a row; Ctrl+Home/End to grid corners; PageUp/Down use visible row count. Enter/F2
enters a cell editor/control; Escape returns to the cell. Arrow keys inside text/select/menu
controls belong to that control. Tab leaves grid navigation normally; no focus trap.

Shift+movement extends ranges only when opted in. Ctrl/Cmd+C uses `createCellRange` and `copyText`
to serialize displayed text as TSV; a spanned cell contributes its text once and blank covered
cells. Never hijack copying within an editor. Announce range dimensions and copy completion.
After model changes, retain focus by row/column identity, otherwise nearest available cell.
Virtual reveal must focus only after binding and cancel pending requests on unmount.

Reorder uses Space/Enter pickup/drop, arrows/Home/End move and Escape cancel. There is no APG
reorder pattern; do not claim one. Resize is an APG window-splitter-style separator with
`aria-label`, orientation, min/max/current values. Expand controls follow disclosure semantics.
Menus, checkboxes, switches and nested editors use their existing APG tests. Announce sort,
selection count and expansion once per committed change, not mount/render/controlled echo;
agent actions already announce at the bridge, so suppress duplicate local agent announcements.

Use `checkComponent` with its current `parts` fixtures, root `className`/ref checks and cleanup;
use pattern `grid` only for the opted-in fixture. It checks names/testid/analytics/conventions,
and server/direction with a primitive fixture; it is not only a `checkPattern` alias. Test all
exported interactive parts with attributes on the actual target, handler composition and
consumer `preventDefault`. Preserve TestIdProvider/useTestId cascade and explicit overrides;
no generated id if no root id. Locate by `data-testid`; role queries only for a11y assertions.

Create `Twin/ANALYTICS_GAPS.md`. Preserve honest MF-4, ROW-1/2 and CG-1/2/3 entries unless a
real composition seam closes them. Keyboard resizing alone does not close CG-1's attribute
reachability gap. This spec does not add analytics-only slot props or force new system-column
parts: retain existing closed targets with callbacks, owner and next decision point, and
record root wrapper semantics. Exported sort/menu/settings/scroll/BulkBar controls must forward
arbitrary attributes/ref/handlers to their actual controls. Never blanket-stop click bubbling.

Browser scenarios in `packages/design-system/scripts/lab-a11y/table.scenarios.ts` cover both
scrollers, real offscreen reveal, sticky/pinned overlap, prepend stability, scroll edges,
resize drag/keyboard/RTL, all three reorder sites, virtual drop plus autoscroll, cancel before
menu close, and action-bar escape/focus/exit. Use lab overlay presence/`holdExit` integration;
do not reintroduce a homegrown exit timer over the current overlay lifecycle. Assertions use
geometry and state, not dnd-kit-specific transforms or exact animation duration.

## Files and reviewable milestones

Mirror DS filenames in `Twin` for the implementation groups below, preserving private import
boundaries. Each component/hook gets one file; split existing multi-component DS files when
redrawing. Every milestone updates `API.md`, tests and its stories before commit. Milestones
are PR-sized logical changes; no actual PR/push is authorized by this design.

| Step | Files owned and tests added | Acceptance and gates |
| --- | --- | --- |
| T1 Core | `Table.tsx`, `types.ts`, `index.ts`, `TableContext/{TableContext.ts,TableProvider.tsx,types.ts,useTableContext.ts,index.ts}`, `TableInner/{TableInner,TableInnerContainer,TableInnerWindow}.tsx`, `TableHead.tsx`, `TableHeadCell.tsx`, `TableColGroup.tsx`, `TableRow.tsx`, `TableBody/{TableBody,TableBodyCell,TableFillerCell,TableFillerRow}.tsx`, `TableEmptyState.tsx`, `TableLoadingState.tsx`, `TableMasterCellActions.tsx`, `TableSortHandler.tsx`, `TableSortTrigger.tsx`; local `lib/{useTableValue,withTableState,useColumnPinning,useHeadCellOverride,createSelectionColumn}` and needed DS leaf re-exports; `Table.test.tsx`, `Table.core.ds.test.tsx`, `Table.reactivity.core.ds.test.tsx`, `Table.stories.tsx`, `API.md`; complete TableCellEditable move/rename manifest and root re-exports below; discovery/exemption changes | Default sorting, selection/Shift/select-all, loading, active row and master menu match DS; consumer hook callbacks survive updates without remount; renamed cells preserve oracle/pairing/look contracts. Gates B+L+A. |
| T2 Virtual and paging | `TableBody/{TableBodyVirtualizedCore,TableBodyVirtualizedContainer,TableBodyVirtualizedWindow}.tsx`, `TableImperativeBridge.tsx`, `lib/tableVirtualizerAdapter.ts`, `TableBody/{useResetVirtualizerOnDataChange,useSmoothScrollOnSort}.ts`, `hooks/useWindowScrollRoot.ts`, `hooks/infiniteScroll/{useInfiniteScroll,useScrollEdge,useInitialAnchor,usePrependScrollAnchor}.ts`, `Table.virtual.test.tsx`, hook oracle copies | Both modes, initial anchor, near/far/smooth scrollToRow, append/prepend/replacement, measure changes and concurrent loading; no phantom edge load on initial anchor. B+L+P+A. |
| T3 Columns | `TableResizeHandler.tsx`, `TableColumnMenu/` all six exported components and barrel; `TableSettingsMenu/` four exported parts, `TableSettingsMenuSlot.tsx`, both private context files and barrel; `TableScrollHandler.tsx`, split Left/Right files, `TableScrollHandlerSlot.tsx`, `TableScrollHandlerContext.tsx`, `hooks/{useHorizontalScrollState,useWheelHorizontalScroll}.ts`; `Table.columns.test.tsx`, `Table.columns.ds.test.tsx` | Pinning shadows, resize limits, grouped menu lists, deferred commit/reset, custom header/scroll/settings overrides and attribute forwarding. B+L+P+A. |
| T4 Reorder | Foundation reorder extension/tests; `lib/{useColumnDnd,useRowDnd,columnDndStyles,getDndStyles,rowDropTarget}.ts`, `lib/createDragHandleColumn.tsx`, `TableBody/{TableBodyRowDndContext,TableRowOverlay}.tsx`, `Table.reorder.test.tsx`, `Table.reorder.ds.test.tsx`, keyboard DS oracle, browser scenarios | Locks invariant, same-group only, virtual targeting, controlled refusal, header click vs drag, settings Escape routing; no dnd-kit reachable. B+L+P+A. |
| T5 Rows and action bar | `StickyGroupParent.tsx`, `hooks/{useStickyGroupParent,useMasterCell,useTableState}.ts`, `TableRowExpanded.tsx`, `lib/createExpandColumn.tsx`; `TableActionBar/{TableActionBar,TableActionBarProvider,TableActionBarAnchor,TableActionBarSelection}.tsx`, `TableActionBarAnchorRefContext.ts`, barrel; `Table.rows.test.tsx`, `Table.action-bar.ds.test.tsx` | Grouping/subrows/full-width/empty groups/group expand column and expanded rows compose with virtual rows; bar follows visible table bottom and Escape clears once. B+L+P+A. |
| T6 Grid and recipe | gridFocus span extension/tests; `tablePrimitive.ts`, `lib/tableGridRows.ts`, `Table.grid.test.tsx`; `Recipes/DataTable/{DataTable.tsx,DataTableActionBar.tsx,index.ts,DataTable.stories.tsx,API.md}`, `Recipes/compositions.test.tsx`, `Lab/docs/behaviors/bind-size-handle.mdx`, `Lab/docs/behaviors/create-virtualizer.mdx`; `Table.editors.test.tsx` | Grid is off by default; spanning virtual rows navigate/copy correctly; editor/menu keys isolated. Recipe has no second useTable/virtualizer/sizeHandle/selection engine or compiler opt-out. B+L+P+A. |
| T7 Agent and closure | `lib/tableAgentModel.ts`, `Table.agent.test.tsx`, `ANALYTICS_GAPS.md`, `Table.scenarios.test.tsx`, `Table.look.test.tsx`, `Table.analytics.test.tsx`, `Table.testid.test.tsx`; Storybook story descriptions and `API.md`; shared integration files below | All agent actions/model reads, bounded payloads and marks; full DS oracle/scenario matrix, exclusion removal, docs and size comparison. B+L+P+A, then merged full-lab A. |

T1 → T2 → T3 → T4; T5 can follow T1 but must be reconciled with T2 before T6. T6 follows T4/T5;
T7 closes the sequence. Gate L is required and green at every milestone. At T1, initialize
temporary Table-only `SCENARIO_EXEMPTIONS` for exact titles returned by dsScenarios('Table')
not yet implemented, each with its assigned T2–T7 milestone as the reason. Temporary
TWIN_EXEMPTIONS are allowed only for genuinely absent checks; core look/analytics/testid tests
must land in T1 (Table.look.test.tsx, Table.analytics.test.tsx, Table.testid.test.tsx); T7
completes their full feature matrix. Add comparison stories with their implemented milestone,
and mirror all integrated DS Table stories by T7. Freeze that initial backlog; later milestones
only remove entries or convert
a title into a real registered browser scenario. Existing shrink-only tests reject stale entries.
T7 leaves no temporary entries; justified why:'browser' entries remain and must match real
BROWSER_SCENARIOS exactly. Never add PENDING_TWINS or skip coverage.test.ts.

T1 discovery migration is mandatory, not deferred:

- Adding Twin/index.ts makes labTwins stop at Table, so EditableCell is now part of Table.
  Update `Lab/tests/coverage.test.ts` and `packages/design-system/scripts/dsFolder.test.ts`
  to expect Table and not Table/EditableCell; twinOfPath for the nested story returns Table.
  dsFolder('Table/EditableCell') still resolves the DS folder and remains valid.
- Update `scripts/size-twins.ts` BASIC: remove Table/EditableCell, add Table with Table,
  TableActionBar and TableCellEditableText as representative lab parts. Resolve the matching
  DS basic imports through the explicit old-name map below; whole-folder size includes both.
- Re-key any existing nested exemption/acceptance entries to Table only when they exist;
  none were found at research time. EditableCell tests and scenarios count recursively toward
  Table. All 37 currently extracted DS scenarios (including EditableCell) belong to Table.
- Add a pairing regression in `scripts/lab-a11y/pairs.test.ts` using storyPairs: nested
  TableCellEditable/TableCellEditable.stories.tsx explicitly pairs InlineCellEditing with
  components/Table/Table.stories.tsx, including a colliding story-name fixture. There is no
  DS EditableCell.stories.tsx. Follow the explicit source-file override below; keep existing
  basename matching for other twins and do not flatten paths or rewrite DS source names.
- Remove Table from NO_TWIN in T1 once its comparison story exists. Gate A uses only Table;
  passing Table/EditableCell or Table/TableCellEditable is an unknown-twin failure. T1
  re-exports only the renamed TableCellEditable components/types from the Table root.

### T1 editable-cell rename: exact file and compatibility contract

Move all eight existing files from `Twin/EditableCell` into `Twin/TableCellEditable` in the
same T1 change that adds Twin/index.ts. The old lab folder must be absent afterward; production
`DS/EditableCell`, DS/Table's barrel and all DS stories/tests keep their current paths/names.
There are no lab-local classes.ts/constants.ts to move: keep the direct safe imports/re-exports
from DS/EditableCell/classes.ts and constants.ts, and keep their exported helper names unchanged.

| Existing path relative to Twin/EditableCell | New path relative to Twin/TableCellEditable | Required edits |
| --- | --- | --- |
| `EditableTextCell.tsx` | `TableCellEditableText.tsx` | Rename component, Props interface and displayName; root data-slot becomes table-cell-editable-text. |
| `EditableSelectCell.tsx` | `TableCellEditableSelect.tsx` | Rename component, Props interface and displayName; extract private trigger as below; trigger slot becomes table-cell-editable-select. |
| `index.ts` | `index.ts` | Export only new component/Props names; retain EDITABLE_CELL_COLUMN_META and editableCellVariants. |
| `EditableCell.ds.test.tsx` | `TableCellEditable.ds.test.tsx` | Alias imports only, as shown below; keep describe/test titles and assertion bodies. |
| `EditableCell.test.tsx` | `TableCellEditable.test.tsx` | Update Lab component/Props names and story import; retain DS names, behavior assertions and look checks with the two slot aliases below. |
| `EditableCell.scenarios.test.tsx` | `TableCellEditable.scenarios.test.tsx` | Update story import/comments; preserve all five DS e2e scenario titles and outcomes. |
| `EditableCell.stories.tsx` | `TableCellEditable.stories.tsx` | Lab imports/meta component/subcomponents use new symbols; preserve the title and InlineCellEditing story name below; DS half uses old symbols. |
| `API.md` | `API.md` | Rename heading/API/Props/slot table and oracle filename; describe Table root composition, retained standalone td support, and the rename migration. Remove "the lab has no Table twin". |

Add `Twin/TableCellEditable/TableCellEditableSelectTrigger.tsx` for the private trigger
currently co-located inside EditableSelectCell.tsx: one component per file, no public barrel
export for that helper. Its usePart(select, 'trigger', ...) slot-name override changes to
`table-cell-editable-select`; keep the kernel select root/control/content slots untouched.
Both public cells keep their existing DOM/ref targets, callbacks, keys, focus/blur behavior,
class recipes, attribute forwarding and test-id derivation. No compatibility exports under
EditableTextCell/EditableSelectCell remain in either lab barrel.

The complete 14-test copied DS oracle asserts text Enter/blur/unchanged/Escape behavior,
selection/placeholder behavior, analytics/handler forwarding and `cell--input`. It never
asserts either old component displayName or either old data-slot. Preserve every assertion
and its original component identifiers through these test-only import aliases:

```ts
import { TableCellEditableText as EditableTextCell } from './TableCellEditableText';
import { TableCellEditableSelect as EditableSelectCell } from './TableCellEditableSelect';
```

Keep test IDs independent of component/slot renaming: consumer IDs remain verbatim, text
editor derives exactly `--input`, and select keeps its existing root/trigger ID behavior.
Story/e2e IDs stay `editable-text-cell`, `editable-text-cell--input` and `editable-select-cell`;
category/placeholder naming and every existing select-part suffix stay unchanged. New tests
locate these nodes by data-testid (role assertions are allowed), then assert their new
`data-slot` attributes; never locate by data-slot. Add type-compatibility assertions for new
Props against aliased DS Props; public name changes must not widen or narrow attributes.

The lab look helper already accepts `aliases`. In TableCellEditable.test.tsx pass
`{'table-cell-editable-text': 'editable-text-cell',
  'table-cell-editable-select': 'editable-select-cell'}` to every relevant lookParity call,
including open-select and edit-mode cases. Preserve current popup/hidden-select exemptions;
do not add either cell to ignoreSlots, mutate its DOM to old slots, or change the shared helper.
This renames comparison identities only; classes and state/ARIA comparisons still run.

Story/pairing contract:

- Preserve `title: 'Behaviors/Components/EditableCell'` and exported `InlineCellEditing` (the
  displayed story name remains Inline Cell Editing); update visible component docs to the new
  names. Folder/source filename and component metadata change, Storybook navigation/id does not.
- The DS source is `components/Table/Table.stories.tsx` / `InlineCellEditing`; DS e2e lives at
  `components/Table/EditableCell/EditableCell.e2e.ts`. Neither source moves. Build the renamed
  lab story as the same inline Table composition using the T1 Table and new cell names; keep
  an inline one-row plain-td fixture in unit tests to retain standalone-cell coverage.
- The lower half is the post-#609 DS story using DS's original names. Its lab-ds-halves marker is
  `DS: InlineCellEditing (from components/Table/Table.stories.tsx)`. Generate/check that marked
  half using the existing script; no symbol-name rewrite in the generator or DS source edit.
  The marker explicitly identifies the DS source despite the different lab filename.
- In `packages/design-system/scripts/lab-a11y.ts`, add a narrow source-file override for
  `./src/lab/components/Table/TableCellEditable/TableCellEditable.stories.tsx` to
  `./src/components/Table/Table.stories.tsx` before ordinary basename matching. Match the
  exact story name within that file and fail if absent; don't silently fall back to a different
  same-named story. Extend `scripts/lab-a11y/pairs.test.ts` to verify this override with another
  same-name DS entry and preserve existing FilterInput basename-pairing tests.
- Keep this as Table's single InlineCellEditing comparison story: do not duplicate that export
  in Twin/Table.stories.tsx when mirroring the remaining Table stories. Recursive coverage
  still covers every DS story once; lab:a11y goto by twin/story stays unambiguous. Existing
  scenario/lab-only tests may select the first matching test ID in the multi-row composition,
  as the DS e2e does, while preserving titles and assertions; copied DS unit oracles still render
  individual cells and need no selector changes.

Discovery/documentation/reference sweep in T1:

- `scripts/dsFolder.test.ts` must assert labTwins contains Table, neither nested folder, and
  twinOfPath('Table/TableCellEditable/TableCellEditable.stories.tsx') is Table.
  dsFolder('Table/EditableCell') still resolves the untouched DS folder; do not alias the new
  nested path into a second twin. Update old explanatory path examples in scripts/dsFolder.ts,
  scripts/lab-a11y.ts and Lab/tests/coverage.test.ts to show the root/nested distinction.
- size-twins BASIC uses TableCellEditableText under the Table key; remove the old nested key.
  Its current basic() filters a shared name list against each barrel, so merely renaming BASIC
  would silently omit the DS cell. Add `scripts/twinBasicParts.ts` with pure
  `resolveBasicParts(twin, names, side: 'ds' | 'lab')`: for Table/DS only map
  TableCellEditableText → EditableTextCell and TableCellEditableSelect → EditableSelectCell;
  all other names/sides stay unchanged. size-twins.ts uses it before its export-name filter.
  `scripts/twinBasicParts.test.ts` verifies both names/sides and an unaffected non-Table twin.
  Full and basic bundles now compare the same parts without old-name lab exports.
  No Table/TableCellEditable coverage, browser or acceptance key is introduced. Re-key old
  Table/EditableCell entries only if present; all nested tests count recursively under Table.
- Update Lab/README.md's folder-layout example and existing editable-cell inventory row to the
  new lab path/names, Table ownership and retained plain-td use. Keep the DS source path old.
  Update Twin/API.md and the moved API.md with both renamed Props and new slots; add table-api
  T7 to Lab/MIGRATION.md and correct editable-cell-api's obsolete same-slot statement.
- An initial search found no EditableCell imports in Recipes/DataTable or other recipe sources.
  Do not invent a pre-existing rename there. T6's rebuilt DataTable stories/API and any added
  editable examples import TableCellEditableText/Select through `../../components/Table`,
  never the obsolete nested path. Sweep `Lab/Recipes/DataTable/{DataTable.tsx,DataTableActionBar.tsx,
  index.ts,DataTable.stories.tsx,API.md}` and Recipes/compositions.test.tsx before T1/T6 closure;
  update any reference introduced by parallel work. Existing helper constants stay unchanged.

T1 acceptance includes all moved unit/oracle/scenario tests, both Props compatibility checks,
new slot assertions, unchanged test-ID suffixes, lookParity with only identity aliases, explicit
story-pairing tests, regenerated DS-half check, real metadata story gate and `lab:a11y Table`.
Run gate L including the moved subtree and
`npx rstest run scripts/twinBasicParts.test.ts`, then gate A locally; do not postpone rename/pairing proof
to T7. A repository search may retain old names only in production DS, DS-half imports/markers,
test-only oracle aliases, migration history and explanations of the old API, never lab exports.

Assign previously implicit helpers explicitly: T1 owns/reuses direct leaves
lib/{createTableColumnHelper,constants,useContainerWidth,collectDirectChildren,containsDirectChild}
and any needed barrels; T2 owns TableBody/lib/{getDocumentOffsetTop,measureRowElement} plus
the scrollRoot adapter. Every source is closed over the dependency test; splitting hooks or
components obeys the one-file rule.

DataTable composition maps `rows` → `data`, `onLoadPrevious` → `onStartReached`, pending status
→ `isLoadingPrevious`, and initialRow index → `initialScrollToRowId` via `getRowId`. It owns
ordinary selection/sizing state passed to Table and composes TableActionBar. Update its story
to DS `TableColumnDef`/helper and omit `selectColumn`; document the recipe-local break. Reword the two named behavior
docs to attribute sizing/virtualization to the Table twin rather than to DataTable. No skill
reference currently mentions DataTable, so do not invent an edit under wallarm-ui/references. Preserve
error/retry/end status UI outside the Table using existing status recipes. The current
`Recipes/compositions.test.tsx` bans lab imports: add a narrowly scoped allowance only for
DataTable's `../../components/Table` import, with a rejection test for unrelated lab imports.
Document that this is a lab-stage path replaced by the published Table subpath at the swap.
Do not weaken the import rule for other recipes or move Table into production to satisfy it.

### Oracle manifest

Partition `DS/Table.test.tsx` by its complete top-level describe blocks. These are separate
`.ds.test.tsx` files, not skipped tests in a whole-file copy. Preserve every assertion and
nested title verbatim; extract shared test-only fixtures to `Lab/testing/tableOracle/tableOracleFixtures.tsx`
(one component per fixture file if needed). Keep these in the already-excluded lab testing
helper tree so noArk does not treat DS oracle fixtures as implementation. Non-Table fixture imports such as DS Avatar and
Button remain DS imports; only implementation-under-test imports switch to Twin. Test fixture
imports are not evidence that the production twin depends on DS interactive components.

| Owning milestone / destination | Exact top-level describe titles from Table.test.tsx |
| --- | --- |
| T1 `Table.core.ds.test.tsx` | Attribute pass-through (compound seams); Click resolution; Master cell click; Sort handler: default (auto-render) — no per-button analytics seam; TableSortTrigger: per-column compound seam; SelectAllHeaderCell: header checkbox states; Last row bottom border (container frame owns the bottom edge); Loading skeleton bottom border; Agent cell |
| T2 `Table.virtual.ds.test.tsx` | Empty state layout |
| T3 `Table.columns.ds.test.tsx` | TableColumnMenu: default auto-render (legacy behavior); TableColumnMenu: per-item compound seam (consumer-supplied children); TableSettingsMenu: trigger analytics seam; TableSettingsMenu items: partial-override analytics; TableSettingsMenu: columnGroups (labeled sections); TableScrollHandler: table-level composition analytics; TableSettingsMenu: onSettingsOpenChange; TableSettingsMenu: deferColumnVisibility; Column widths follow the rendered order; Table: column order after a reset |
| T4 `Table.reorder.ds.test.tsx` | Row reordering inside sub-row groups |
| T5 `Table.action-bar.ds.test.tsx` | TableActionBarSelection: bulk action-bar composition analytics |

`Table.reactivity.test.tsx` has two broad describes spanning multiple milestones. Preserve
those outer titles in each partition and assign their individual tests as follows:

| Destination / milestone | Test titles (within the original describes) |
| --- | --- |
| `Table.reactivity.core.ds.test.tsx`, T1 | reflects every sort toggle in the header and the row order; re-runs consumer header and cell renderers on state changes; keeps a function header with hooks working across non-state re-renders; re-reads context in a function header; re-reads context in renderMenuAction |
| `Table.reactivity.columns.ds.test.tsx`, T3 | updates header and body cell widths on every column sizing change; pins and unpins a column from its header menu; hides and shows a column from the settings menu, keeping the switch in sync; replaces the default sort trigger and column menu in the first render; never renders the default sort trigger or column menu next to custom ones; mounts a function header once, with or without custom parts; keeps header state that shows and hides a custom column menu; brings the default sort trigger back when the custom one goes away |
| `Table.reactivity.rows.ds.test.tsx`, T5 | selects all rows from the header and deselects them again, with the action bar following; moves the last-row border between the row and its expanded content on expand and collapse; keeps hooks and re-reads context in renderExpandedRow; keeps hooks, own state, context and getters fresh in every consumer callback; keeps hooks and getters fresh in renderGroupRow |

Create `Twin/tests/oracleManifest.ts` and `Twin/Table.oracle-manifest.test.ts` in T1: record
source describe/test paths, destination and milestone; check every source test is assigned
exactly once and every landed partition retains its titles/assertions. Future partitions are
manifest entries, not runtime imports, skips or stubs. T5 requires all partitions present;
T7 verifies the complete oracle set against the integrated DS source. AST comparison may ignore
implementation import paths and shared fixture extraction, never assertion bodies. If upstream
adds a block, assign it explicitly before proceeding; don't silently exclude it.

Copy unchanged assertions, fixtures and test titles, changing only implementation import paths
to the twin; use `.ds.test.ts[x]` suffixes beside the corresponding twin files. Do not silently
weaken assertions to match the new implementation:

- `DS/Table.test.tsx`, `DS/Table.reactivity.test.tsx` partitioned as above.
- `DS/lib/createSelectionColumn.test.tsx`.
- `DS/lib/__tests__/{detectDataChange,getRowKey,scrollRoot}.test.ts`.
- `DS/hooks/__tests__/useWindowScrollRoot.test.ts`.
- `DS/hooks/infiniteScroll/__tests__/{useInitialAnchor,usePrependScrollAnchor,useScrollEdge}.test.ts`.
- `DS/TableBody/__tests__/useResetVirtualizerOnDataChange.test.ts`.
- `DS/TableBody/TableBodyRowDndContext.test.tsx` (keyboard reorder, omitted by the old roadmap).
- Existing `Twin/EditableCell/EditableCell.ds.test.tsx` moves to
  `Twin/TableCellEditable/TableCellEditable.ds.test.tsx`; only its import lines alias the new
  lab symbols to the original DS names, so all oracle titles/assertions stay unchanged.

For private virtualizer hook oracles, provide the narrow local compatibility adapter (`measure`
means reset; `scrollToIndex` maps to behaviors) instead of importing TanStack Virtual. The row
DnD oracle sends `code` without `key`: the twin adapter must tolerate that shape and retain the
sortable accessible handle description; add real-browser key tests too. Port the interaction
and accessibility titles from `DS/Table.e2e.ts` and existing EditableCell e2e; never duplicate
EditableCell's already-covered tests. Pure layout cases belong in browser scenarios with a
matching `why: 'browser'` coverage entry, not an inert test with the right name.

### Gate commands

Bootstrap from root: `pnpm install --frozen-lockfile`, `pnpm build:configs`. Gate groups:

- **B:** in `packages/behaviors`, `npx rstest run`; in parallel run
  `pnpm --filter @wallarm-org/behaviors typecheck` and changed-file `pnpm biome check`.
  Then `pnpm --filter @wallarm-org/behaviors build`, followed by `check:types`,
  `compiler:audit`, `docs:check`, `size` (same filter). Run `check:packed` at closure.
- **L:** after B build, in `packages/design-system`, `npx rstest run src/lab
  src/patternBaseline.test.tsx`; in parallel run DS `typecheck` and `compiler:audit`.
  Run DS `check:closure`, `size:twins`, then in that package
  `npx rstest run scripts/metadata/__tests__ scripts/dsFolder.test.ts scripts/lab-a11y/pairs.test.ts` (includes story-components with jsxHelpers
  and story-source). Add no bespoke story-source tests and no new ALLOWED entries.
  Copy/mirror DS stories from the integrated post-#609 source, including inline fixture data.
  Run `pnpm exec tsx scripts/lab-ds-halves.ts --write <story-path>` there, inspect the result,
  then `--check`; never import DS story modules into lab stories.
- **P:** `pnpm --filter @wallarm-org/behaviors test:browser` after all pointer/drag/scroll
  changes, including virtualizer and resize integration. Add browser regressions under
  `B/src/tests/perf/layout.browser.test.tsx` only when foundation hot-path counts need coverage.
- **A:** build behaviors, serve `pnpm --filter @wallarm-org/behaviors storybook` on 6008,
  wait for HTTP readiness, then serve DS `storybook:lab` on 6007. Wait for its iframe/index;
  run `pnpm --filter @wallarm-org/design-system lab:a11y Table` with
  `STORYBOOK_URL=http://localhost:6007`. Exit 3 is missing infrastructure, not a pass.
  At closure run full `lab:a11y` for twin comparisons and registered browser scenarios.
  Primitive stories are a separate command, from repo root with the behaviors Storybook URL:
  `STORYBOOK_URL=http://localhost:6008 node scripts/check-axe.mjs packages/behaviors/stories --root packages/behaviors`.
  Table adds no primitive story, but the combined closure run must keep this baseline green.

Run the real required commands before each implementation commit; `pnpm test` is watch mode.
No hand memoization, no local/shared JSX components or module-level JSX helpers in stories;
write the full composition inline, hooks in the story, data in that story source. Overlay
stories start closed. Generated docs are rebuilt, not hand-edited or committed.

## Coordination and merge order

Both sessions may develop independently. Table integrates first; Charts rebases on that
integration before its final gate run. This order affects shared-file reconciliation only.

| Shared surface | Table ownership | Charts ownership / merge rule |
| --- | --- | --- |
| `lab/tests/coverage.test.ts` | T1: migrate discovery assertion and remove Table from NO_TWIN. Preserve chart title filter and empty `PENDING_TWINS`. | Remove the `Charts/` blanket title exclusion when all ten chart folders pass. Union both changes; never add pending entries. |
| `lab/MIGRATION.md` | Append `table-api`, including rename/slots; correct the obsolete same-slot claim under existing editable-cell-api without duplicating its row. | Append chart sections; preserve both. |
| `B/size-budget.json` | Update measured foundation deltas after B build. | Recompute after rebase, including chart entry/parts; never pick one side's entire JSON. |
| Generated B/docs and B/dist/metadata; tracked a11y report | Generated docs remain ignored. T7 commits the regenerated `docs/superpowers/specs/2026-12-03-agent-toolkit-phase4/a11y-parity.md` with full-run evidence. | After integration Charts reruns the complete suite and commits the authoritative merged report; never hand-merge generated report text. |
| `packages/design-system/scripts/lab-a11y/{scenarios,accepted}.ts`, `packages/design-system/scripts/lab-a11y.ts` | Add table-only entries, import `table.scenarios.ts`; any Table key-fixture dispatch is Table-owned. | Add chart-only files/imports/keys; merge maps by key, never overwrite. Accepted differences require actual observed non-regression reasons. |
| `lab/tests/coverageExemptions.ts`, `agentViewExemptions.ts` | Table-only entries; no broad exemption. | Chart-only entries; union, remove stale entries. |
| `B/src/index.ts`, `react/index.ts`, docs model/groups | No new Table exports required. Reorder/gridFocus use existing docs groups. | Chart primitive/parts export and doc discovery changes exclusively Charts-owned. |
| `lab/README.md`, TableCellEditable API/stories, `lab/Recipes/compositions.test.tsx`, DataTable API and the two named behavior docs | Table alone. | No edits/import dependencies on unfinished Table. |
| `B/src/tests/perf/layout.browser.test.tsx` | Table hot-path additions only. | Charts uses chart primitive browser tests and scripts/lab-a11y/charts.scenarios.ts; no edits here. |
| `scripts/check-closure.ts`, `size-twins.ts`, `dsFolder.ts`, `dsFolder.test.ts`, `twinBasicParts.ts`, `twinBasicParts.test.ts`, `lab-a11y/pairs.test.ts` | Table discovery/BASIC/name/pairing updates at T1 and Table closure cases. | Chart entries only; preserve Table checks and regenerate aggregate results. |

Neither session edits `B/src/behaviors/moving-and-resizing/sizeHandle.ts` or its tests.
Table consumes it unchanged; the revised Charts design uses index-valued zoom controls and
drops the proposed largeStep extension. If subsequent approved foundation work changes it,
re-run Table resize oracles including Shift+Arrow before integration.

The charts fallback uses a plain semantic table, not this twin, so Charts never waits on T1–T7.
Twin documentation is `Twin/API.md` plus story descriptions/docs parameters, matching the
existing lab convention. Do not create Table.mdx or docs/Table.md. The two behavior MDX edits
in T6 are explicit ownership exceptions to the shared-doc rule; other guide/index pages stay
untouched. Foundation docs are generated from extended sources. No new behaviors Table story page
is required for a lab-local primitive.

## Baseline verification and roadmap corrections

At this revision, pending twins is an empty set and Table is in NO_TWIN, rather than an
entry to remove from a pending list. Paths now include lab/components. EditableCell is
committed; the user subsequently chose its T1 lab-only rename to TableCellEditable. The DS
editing story is in Table/Table.stories.tsx, not a nested EditableCell story file. ConsumerRender
supersedes the old useRenderEveryTime reference, sticky-group code
is context/virtualizer-coupled and cannot be copied untouched, noArk does not ban dnd-kit, and
virtualizer has scrollToIndex rather than scrollToItem. Reorder still needs locks/drop guards
and now needs an explicit virtual-target resolver; agent query pages labels at 50, with from.
Callbacks cannot gain extra arguments while the unchanged DS tests remain the oracle.
The implementation baseline includes main's real story-components/JSX-helper gate and inline
story/fixture work; the earlier spec's missing-gate claim applied only to its old checkout and
is withdrawn. ChartDelta is also a real shared internal; no conclusion here relies on its absence.

## Risks and unresolved questions

Stable TanStack identities can freeze UI under the compiler: reactivity oracles plus stateful
consumer headers are mandatory. Virtual estimates and expanded-row heights can invalidate
anchors: test delayed measurement, prepend and far jumps together. Locks can corrupt order:
test invariant preservation after every intermediate draft, not just drop. Label ambiguity can
act on the wrong row: require exact disambiguated labels and fail atomically. Recipe import
policy conflicts with the requested rebuild: the narrow documented exception above resolves it.

No implementation-blocking questions remain. External consumer counts for migration rows and
product-specific agent labels are not knowable from this checkout; retain “not surveyed” and
require the consuming app to supply accessible labels. Do not reopen the three user-overridable
defaults while implementing. If an unchanged DS oracle truly conflicts with a required additive
capability, record the exact test and difference for review; never relabel a changed assertion
as an unchanged oracle.
