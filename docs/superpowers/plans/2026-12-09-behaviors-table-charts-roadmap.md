# Behaviors for Table and Charts — Roadmap

> Future plan, not an implementation plan. Each milestone below gets its own step plan
> (`docs/superpowers/plans/<date>-behaviors-lab-<step>.md`) before work starts.

**Date:** 2026-12-09 · **Branch context:** `ispashkov/feat-behaviors` · **Status:** draft for review

## 1. Why

Table and SimpleCharts are the two biggest DS components with no twin in the lab. Table is the
densest Ark consumer left (action bar popover, DropdownMenu, Select, Checkbox, Switch, Tooltip,
ScrollArea) and carries `@dnd-kit/*` and `@tanstack/react-virtual`; the swap can't finish without it.
Charts have no keyboard path to their data at all: the plot is `aria-hidden` and the legend is
the only accessible representation. Both are what an agent most often needs to read ("which IPs
hit most", "how many attacks yesterday") and act on (sort, select, expand, run a row action).

## 2. Goals and non-goals

**Goals**

- A lab `Table` twin with the DS API and look, on TanStack + behaviors + lab twins: no Ark,
  no `@dnd-kit`, no `@tanstack/react-virtual`. The DS Table tests are the oracle.
- An agent can read a table's rows and state from the row model (not from the DOM, so virtualized
  rows count) and act on sort, selection, expansion, visibility, editable cells and row actions.
- Charts: one tab stop per plot, arrow keys walk points and series, the focused point shows the
  same hover popover and is announced, legend toggles are real toggle buttons. An agent reads the
  chart's data and toggles series or sets the zoom range.

**Non-goals**

- **TanStack Table stays the model.** Sorting, grouping, expanding, pinning, visibility and the row
  models are TanStack's; behaviors adds interaction (focus, keys, drag, sizing, virtual rows,
  paging, overlays), never a second table model. The lab `Recipes/DataTable` already proves the
  split works.
- **Recharts stays the renderer.** It owns scales, paths, axes and layout; behaviors owns focus,
  keys, announcements, popover placement and the agent surface. Replacing it (own SVG on
  `d3-scale`) is argued against: thousands of lines for a renderer we don't need to own, and every
  chart's look would have to be re-proved. Revisit only if recharts blocks reading point
  coordinates (see open question 6).
- No new table features (column filters inside the header, spreadsheet editing as default,
  server-side models). Filters stay `FilterInput` / `FilterDropdown` and paging stays `Pagination`,
  both already twinned.
- No DS changes: `src/components/Table` and `src/components/SimpleCharts` stay as they are until
  the swap.

## 3. Table

### 3.1 What exists (research summary)

- DS Table (`components/Table`, `TABLE_DESIGN.md`): TanStack v9 core, `useTableValue` /
  `withTableState` / `useRenderEveryTime` for React Compiler; `aria-sort` on headers,
  `aria-selected` on rows; **no grid keyboard model** (Tab walks interactive cells; only
  `EditableTextCell` has keys). Row actions live in the master cell (`meta.renderMenuAction`).
- Lab already has: `Recipes/DataTable` (407 lines — TanStack + `useVirtualizer` on the page
  scroller, `createLoadMore` `edge: 'start'` + `virtualizer.prepend()`, `createKeySelection` Shift
  ranges, `bindSizeHandle` column edges, action bar on `autoPosition` + `pushLayer`),
  `Recipes/RuleTable` (`createGridFocus` + `createCellRange` + copy as TSV), `ActivityHeatmap`
  (`AgentBuilt/ActivityHeatmap`, roving grid + tooltip), and the twins Table needs: Button,
  ToggleButton, Separator, Checkbox, Switch, DropdownMenu, Select, Tooltip, ScrollArea,
  Pagination, InlineEdit (with the Select / date / time editors) and `EditableCell`
  (`src/lab/EditableCell`, in the tree, uncommitted). `BulkBar` (re-exported by Table) is
  Ark-free and reused by path.
- DS reorder is keyboard-capable today: all three dnd-kit contexts (`TableProvider` columns,
  `TableBodyRowDndContext` rows, `TableSettingsMenu` list) register `KeyboardSensor` with
  `sortableKeyboardCoordinates`. Only column resize is pointer-only.
- `ANALYTICS_GAPS.md` open items: MF-4 (select-all checkbox), CG-1..3 (resize handle, settings
  drag handle, header drag), ROW-1/2 (row checkbox, expand toggle).

### 3.2 Gap list per DS Table feature

Legend: **✅ exists** — behavior covers it, wire it; **🔧 needs work** — behavior exists, missing an
option; **➕ missing** — new code needed.

| DS feature | Behaviors / lab part | Status | Note |
| --- | --- | --- | --- |
| Render, sticky header, ScrollArea container | lab `ScrollArea`, CSS sticky | ✅ | copy classes from `Table/classes.ts` (Ark-free) |
| Sorting, `TableSortTrigger`, `manualSorting` | TanStack + `aria-sort` | ✅ | no behavior needed |
| Row selection + select all + Shift range | `createKeySelection` (`toggle`), lab `Checkbox` | ✅ | DataTable recipe has it |
| Action bar (popover at viewport bottom, Escape clears) | `autoPosition` virtual anchor + `pushLayer` | ✅ | DataTable recipe has it |
| Loading / empty state, skeleton rows | DS `Skeleton` (non-interactive, precedent) | ✅ | |
| Column resize (`onChange` live, min/max) | `bindSizeHandle` | ✅ | adds keyboard (separator + arrows): DS has pointer only → difference row, fixes CG-1 |
| Column pinning, shadow | CSS sticky + TanStack | ✅ | |
| Column visibility, settings menu, search, reset, `deferColumnVisibility` | lab `DropdownMenu`, `Switch`, `SearchInput` | ✅ | |
| Column header menu (Move/Sort/Pin/Hide) | lab `DropdownMenu` | ✅ | |
| Scroll handler (← →) | plain buttons + `scrollBy` | ✅ | |
| Column DnD (header is the handle, pinned excluded) | `createReorder` (`orientation: 'horizontal'`, `preview`, `createAutoScroll`) | 🔧 | `disabled` exists (can't be picked up, still moves aside); needs "locked" items (pinned/master) that also never move aside or take a drop |
| Row DnD, `getRowCanDrag`, within-group only | `createReorder`, `createAutoScroll` | 🔧 | needs per-item lock and a "same group" drop filter; virtualized rows: drop target by index, not element |
| Settings menu column list reorder | `createReorder` inside a menu layer | 🔧 | reorder inside an open layer: check Escape routing (drop vs close) |
| Virtualization `container` / `window`, `estimateRowHeight`, `overscan` | `createVirtualizer` / `useVirtualizer` | ✅ | DataTable recipe has both scrollers |
| Infinite scroll both edges, `isLoadingPrevious`, `initialScrollToRowId` | `createLoadMore` (`edge`), `virtualizer.prepend()` | ✅ | |
| `ref.scrollToRow(id, { align, behavior })` | `virtualizer.scrollToIndex` / `scrollToItem` | ✅ | |
| Grouping, sub-rows, `renderGroupRow`, `groupRowSpan` | TanStack | ✅ | |
| Sticky group parent | hand-written (`useStickyGroupParent`) | ✅ | copy as is; not a behavior candidate yet |
| Row expanding, `renderExpandedRow` | `disclosure` per row | ✅ | toggle gets `aria-expanded` + `aria-controls` |
| Full-width rows | TanStack + colspan | ✅ | |
| Master cell click, `activeRowId`, `renderMenuAction` | lab `DropdownMenu` in the master cell | ✅ | never an actions column |
| Editable cells (`EditableTextCell`, `EditableSelectCell`) | `createInlineEdit` via the InlineEdit / EditableCell twins | ✅ | re-export `src/lab/EditableCell` once committed; date/time cells from the same InlineEdit editors are additive |
| Grid keyboard (arrows between cells) | `createGridFocus` (`reveal` for virtual rows) | ➕ (opt-in) | not in DS today: off by default, so the oracle holds |
| Copy a cell range | `createCellRange` + `copy` | ➕ (opt-in) | RuleTable precedent; only with grid keyboard |
| Row/selection announcements ("12 selected", "sorted by Hits, descending") | `announce` | ➕ | DS says nothing; additive |
| Agent surface | `definePrimitive` `agent` key | ➕ | §3.4 |
| Find in page for virtual rows | `findable` on the virtualizer | ✅ (opt-in) | browsers with `hidden="until-found"` only |

### 3.3 Proposed behaviors / primitives

Keep it to what the gap list asks for. Everything else is wiring inside the twin.

**`createReorder` locks and drop filter (🔧, behaviors).** Two options next to the existing
`disabled` (which only stops a pick-up): `locked?: (key) => boolean` — an item that neither picks up nor moves, and that the draft order
never shifts (pinned columns, the master column, group rows, `getRowCanDrag === false`); and
`canDrop?: (key, overKey) => boolean` — rejects a drop target (a row into another group).
(`group` already exists but means "keys that move together", not a drop filter.) Keyboard
pick-up/move/drop and Escape stay as today; DS already reorders by keyboard through dnd-kit's
`KeyboardSensor`, so keyboard reorder is parity the DS tests check, not a new feature (CG-2/CG-3
are analytics gaps, not keyboard gaps). Ports, docs and gates per `packages/behaviors/CLAUDE.md`.

**`createGridFocus` spans (🔧, behaviors, only for the opt-in grid keyboard).** An optional
`span?: (cell) => { row: number; col: number; cols: number } | null` so a full-width, group or
expanded row maps every column index onto its one cell (Up/Down land on it, Left/Right leave it).
Without it the grid keyboard can't cross banner and expanded rows. Skip if grid keyboard is
dropped (open question 2).

**`table` primitive (➕, lab, not behaviors).** A lab-local `definePrimitive({ name: 'table' })`
that holds no table state of its own: its api reads the TanStack instance passed in options
(`table: () => Table<T>`) and exposes `sort(columnId, dir)`, `selectRows(ids, on)`,
`selectAll(on)`, `expand(id, on)`, `setColumnVisible(id, on)`, `revealRow(id)` (scroll + focus the
master cell, so its menu trigger mounts) and `rows({ text?, offset?, limit? })`. It exists for the
agent key and for announcements; React parts keep reading TanStack through `useTableValue`.
Promote to behaviors only if a second TanStack consumer (a consumer repo's grid) needs it.

**No new virtualization, paging or overlay behavior.** `useVirtualizer`, `createLoadMore`,
`autoPosition`, `pushLayer` cover DS Table as the DataTable recipe shows. Lift that code into the
twin; delete the recipe or keep it as the "minimal" composition example (open question 5).

### 3.4 Agent bridge

The table registers one component (`component: 'table'`, label = `aria-label`) through the
primitive's `AgentSurface` (`read` for the summary, `items` for the rows `query` pages through,
`actions` for the setters). Reads come from
the row model, so virtualized and not-yet-rendered rows are visible to the agent; the DOM is
never scraped.

- `snapshot()` — `{ label, rowCount, sorting, selected: n, expanded: n, columns: [{ id, header,
  visible, pinned }], rows: first page }`. Rows are `{ id, label: master-cell text, cells: { [columnId]:
  text } }`, cell text from the column's accessor (or `meta.agentText?: (row) => string` for display
  columns that render JSX — open question 3). Capped like other lists (`limit` 100 in
  `agent.ts`); the snapshot says how many more there are.
- `query({ text, within: table })` — searches all rows in the current row model (after sorting,
  grouping, client filters), returns matching rows with ids, so "find 10.0.4.1" works on 50 000
  rows without rendering them.
- `act` actions: `setSorting`, `setSelected(rowIds)`, `selectAll`, `setExpanded(rowId, on)`,
  `setColumnVisible`, `revealRow(rowId)`. Each change reports source `'agent'` through the
  existing `onSortingChange` / `onRowSelectionChange` / … callbacks (TanStack updater + our
  `details`, same as the other twins).
- **Row actions** stay in the master-cell `DropdownMenu`: `revealRow` mounts and focuses the row,
  the menu trigger is then a popup the bridge already presses by its text. A destructive item is
  marked by the app (`data-agent-confirm="Delete rule?"`), never by the DS.
- **Bulk actions** are the consumer's buttons in `TableActionBar`: plain `press` after `setSelected`.
- **Editable cells** register as their InlineEdit twins (`setValue`), labelled
  `"<column header>, <row label>"` so a step can name them.
- **Filters and pagination** are separate components (`FilterInput`, `Pagination` twins) the agent
  already drives; the table's snapshot names the active page window (`onEndReached` paging: rows
  loaded so far; `Pagination`: its own state).
- `agentView.test.tsx` covers every Table story; an exemption only for drag-only stories, as
  `SortableList` today.

### 3.5 Twin strategy and DS-oracle tests

- Folder `src/lab/Table/`, same file names and exports as `components/Table/index.ts`
  (`Table`, `TableActionBar*`, `TableEmptyState`, `TableColumnMenu*`, `TableSettingsMenu*`,
  `TableScrollHandler*`, `TableSortTrigger`, `EditableTextCell`, `EditableSelectCell`,
  `EDITABLE_CELL_COLUMN_META`, `editableCellVariants`, the `BulkBarSummary*` re-exports,
  `createTableColumnHelper`, `DSTableFeatures`, all types). DS-owned types stay DS-owned.
- Reuse DS files that are Ark-free by path, as the date step did: `Table/classes.ts`,
  `Table/lib/{createTableColumnHelper,getRowKey,isGroupRow,isLastPinnedLeft,
  useRenderEveryTime,dsTableFeatures}.ts`, `Table/primitives/*`, `BulkBar/*`; the gate's
  dirty-file check decides. Import them by file, never through `Table/lib/index.ts` (the barrel
  re-exports `useColumnDnd` / `useRowDnd`, so it pulls `@dnd-kit` in). Anything touching Ark,
  `@dnd-kit` or `@tanstack/react-virtual` is redrawn.
- `lib/tableReactivity.ts` (`useTableValue`, `withTableState`) reads DS's `TableContext`, whose
  value type names `@tanstack/react-virtual`'s `Virtualizer` and the dnd-kit row-reorder types.
  The type-only edge passes `noArk`, but reusing it ties the twin to DS's context. Redraw it
  (88 lines) against the twin's context; keep the same contract.
- Oracle: copy `Table.test.tsx`, `Table.reactivity.test.tsx`, `lib/__tests__/*`,
  `hooks/__tests__/*`, `lib/createSelectionColumn.test.tsx` as `*.ds.test.tsx` (`EditableCell.test.tsx`
  is already copied by `src/lab/EditableCell`),
  unchanged but for the import line. Port `Table.e2e.ts` and `EditableCell.e2e.ts` interaction
  cases as `Table.scenarios.test.tsx`. Look parity (`lookParity`) per story: header, body cell,
  pinned, selected, expanded, group, skeleton, action bar.
- Every difference (keyboard resize, `aria-expanded`, announcements, agent
  surface, dropped `@dnd-kit` pointer quirks) goes into `Table/API.md` → "Differences from DS";
  breaking ones into `MIGRATION.md` under a `table-api` id. Expected breaking: none in props; DnD
  activation distance and drop animation timing may differ (report-only).
- `size:twins` must show the twin smaller than DS + `@dnd-kit` + `react-virtual`.

### 3.6 Milestones (Table)

| # | Milestone | Content | Size |
| --- | --- | --- | --- |
| T1 | Core twin | render, sticky header, ScrollArea, sorting, selection column (+ Shift range, select all), empty/loading, master cell + `renderMenuAction`, `activeRowId`; DS tests for these green | M (3–4 d) |
| T2 | Virtual + paging | `virtualized` both modes, `estimateRowHeight`, `overscan`, both-edge loading, `initialScrollToRowId`, `ref.scrollToRow`; lifted from DataTable | M (2–3 d) |
| T3 | Columns | resize (`bindSizeHandle`), pinning + shadow, visibility, column menu, settings menu (no reorder yet), scroll handler | M (3 d) |
| T4 | Reorder | behaviors: `createReorder` `locked` / `canDrop`; column DnD, row DnD (within group), settings list reorder; `@dnd-kit` gone | L (4–5 d incl. behaviors gates) |
| T5 | Rows | grouping, sub-rows, `renderGroupRow`, `groupRowSpan`, sticky group parent, full-width rows, expanding, action bar (`autoPosition` + layer) | M (3 d) |
| T6 | Cells | `EditableTextCell` / `EditableSelectCell` on the EditableCell twin, date/time cells; optional grid keyboard (`gridFocus` + spans) and range copy | M (3 d; +2 d with grid keyboard) |
| T7 | Agent + gaps | `table` primitive, agent actions, `agentView` stories, analytics re-audit (close MF-4, CG-1..3, ROW-1/2 or record them), docs pages | S–M (2 d) |

Order is fixed by dependencies: T1 → T2 → T3 → T4; T5 after T1; T6 after the EditableCell twin
(`src/lab/EditableCell`) is committed; T7 last. Each milestone ends with its DS tests green and the lab gates
(`noArk`, `coverage`, `agentView`, `conventions`) passing.

## 4. Charts

### 4.1 What exists

- `SimpleCharts`: Chart frame, LineChart, AreaChart, ColumnChart, PieChart, BarList,
  HorizontalBarStack, Metric; recharts with `accessibilityLayer={false}`; plot `aria-hidden`;
  legend rows are `role='button'` + `tabIndex=0` with `aria-current` when selected; hover popover
  is `role='tooltip'` + `aria-live='polite'` (`ChartHoverCard`: a plain styled `div`, placed by
  recharts' `Tooltip` on lines and by DS `Tooltip` on HorizontalBarStack; the zoom popover is a
  plain `role='dialog'` div);
  LineChart zoom (brush + non-modal dialog) and ranges (sr-only description list); hover sync
  between plot and legend by `data-slot` selectors (`lib/hoverSync.ts`).
- Ark reach is small: only `HorizontalBarStack` imports DS `Tooltip`. The rest is DS-only imports
  (`Text`, `Skeleton`, `Badge`) plus date-fns through `lib/timeFormatters.tsx` and the
  `DateFormatProvider` hooks, which the lab rejects (R167). So most chart files can be reused by
  path once those two seams are swapped.
- `SimpleCharts/lib/timeFormatters.tsx` imports date-fns; the lab already has the pure chart time
  formatters from step 11 (`formatChartHour` / `Date` / `DateTime` / `Timezone`).
- Behaviors pieces that apply: `createGridFocus` (series × points by index), `createRovingFocus`
  (legend, BarList rows), `announce`, `autoPosition` with a virtual anchor (popover at a point),
  `bindDrag` / `bindSizeHandle` (zoom brush handles), `toggle` / `toggleGroup` primitives
  (legend), lab `Popover` / `Tooltip` / `HoverCard` twins.

### 4.2 Keyboard and a11y model

One model for every cartesian chart (Line, Area, Column), a reduced one for Pie and bars.

- **One tab stop per plot.** The plot wrapper becomes `role='group'`,
  `aria-roledescription='chart'`, labelled by `ChartTitle`; the SVG stays `aria-hidden`. No focus
  on SVG nodes: recharts re-creates them, and one focus owner is what `gridFocus` assumes.
- **Points by index.** `createGridFocus` with `rows = visible series`, `cols = x values`:
  ←/→ previous/next x, ↑/↓ previous/next series at the same x, Home/End first/last x, Page Up/Down
  ±10 % of the x range. Hidden series are `disabled`. Column charts: same, a stacked column is one x
  with its segments as rows. Pie and BarList: one-dimensional roving (`rows = 1`).
- **Tooltip on focus.** The focused point opens the same `LineChartHoverPopover` content, placed by
  `autoPosition` on a virtual anchor at the point's pixel position (from recharts' computed
  points: recharts 3.10's public `useXAxisScale` / `useYAxisScale` / `usePlotArea` hooks, which DS
  already uses (`usePlotArea` in the zoom brush and column stack) — see open question 6). Hover and focus share one
  "active point" state: whichever moved last wins, so they never show two popovers.
- **Announce values.** On each move, `announce(polite)`: `"Attacks, 12 Mar 14:00, 1 204"` —
  series name, formatted x (lab chart formatters), formatted y (`FormatNumber` rules). The popover
  keeps `role='tooltip'` but drops `aria-live` (the announcement replaces it; otherwise screen
  readers read it twice).
- **Legend toggles.** Legend items become toggle buttons (`aria-pressed`) in a roving group
  (one tab stop, arrows move), Enter/Space toggles; `selected` keeps `aria-current`. Hover sync
  moves from `data-slot` selectors to the shared active-point state.
- **Zoom.** Brush handles become `bindSizeHandle` separators (arrows move an edge, Shift ×10);
  `+`/`-` on the focused plot zoom around the focused x; Enter confirms, as the zoom popover does.
- **Fallback.** A "View as table" disclosure rendering the data as a DS-styled `<table>` is
  available on every chart (off by default; open question 7) — the plainest path for screen
  readers and the one the agent snapshot mirrors.

### 4.3 What lives where

| Concern | Lives in |
| --- | --- |
| Scales, paths, axes, layout, animation, brush geometry | recharts |
| Focus owner, arrow keys, hidden-series skipping | behaviors `createGridFocus` / `createRovingFocus` (no new behavior) |
| Popover placement at a point | behaviors `autoPosition` (virtual anchor) + lab `Popover` content |
| Value announcements | behaviors `announce` |
| Number/time text | lab formatters (step 11) |
| Active point state, hover ↔ focus merge, legend state | lab `chart` primitive (one per chart family, `definePrimitive`) |
| Data readout for agents | the same primitive's `agent.read` |

No chart-specific behavior in `@wallarm-org/behaviors` unless two chart families need the same
non-trivial code that isn't a chart concept (then a generic one, e.g. "focus by index over a
renderer that owns the DOM").

### 4.4 Agent bridge

- `snapshot()` per chart: `{ component: 'chart', kind: 'line', label, series: [{ name, visible,
  selected, count, min, max, last, sum }], x: { from, to } }` — a summary, not every point.
- `query({ within: chart, text })` returns points: `"14:00"` or `"Attacks"` → the matching
  `{ series, x, y }` rows (capped at `limit`); the full data stays reachable without rendering it.
- `act` actions: `setVisible(series, on)` and `setSelected(series)` (legend; through the existing
  `onSelect` / filter callbacks with source `'agent'`), `setRange([from, to])` (zoom, LineChart only).
- Values are formatted as the popover shows them plus the raw number, so an agent can compare.

### 4.5 Twin strategy and milestones

Twins in `src/lab/SimpleCharts/<Chart>/`, same API. Oracle: the charts have mostly e2e coverage
(`*.e2e.ts`) and a few unit tests (`LineChartRange.test.tsx`, `LineChartRange.integration.test.tsx`,
`HorizontalBarStack.test.tsx`, `Metric.test.tsx`); copy the unit tests as
`*.ds.test.tsx`, port the e2e interaction cases as `*.scenarios.test.tsx`, and use look parity per
story (SVG structure is recharts', so compare wrapper/legend/popover classes, not paths).

| # | Milestone | Content | Size |
| --- | --- | --- | --- |
| C1 | Frame + legends | `Chart`, `ChartHeader`, `ChartTitle`, `ChartEmpty`, `Metric`, `ChartDelta`; `ChartHoverCard` reused by path; HorizontalBarStack's DS `Tooltip` → lab `Tooltip`; legend toggles (roving + `aria-pressed`); lab time formatters | M (3 d) |
| C2 | BarList, HorizontalBarStack, PieChart | 1-D roving focus, announce, popover on focus, agent read/actions | M (3 d) |
| C3 | Line / Area / Column | `chart` primitive with `gridFocus` (series × x), virtual-anchor popover, hover/focus merge, announce, agent snapshot/query | L (4–5 d) |
| C4 | LineChart zoom + ranges | brush handles on `bindSizeHandle`, keyboard zoom, zoom popover on lab Popover, `setRange` action | M (2–3 d) |
| C5 | Fallback table + docs | "View as table" (if accepted), `SimpleCharts/docs` accessibility sections for the twins, `MIGRATION.md` `charts-api` rows | S (1–2 d) |

C1 first (everything else uses the frame and the popover); C2 and C3 in parallel after it; C4 after C3.

## 5. Risks

- **TanStack + React Compiler.** The twin must use `useTableValue` / `withTableState` /
  `useRenderEveryTime` like DS; the DataTable recipe's file-level `'use no memo'` is not
  acceptable for the twin.
- **DnD parity.** `@dnd-kit` activation distance, drop animation and collision detection differ
  from `createReorder`; the DS e2e cases are the bar, exact pixels are not.
- **Recharts internals.** Point coordinates come from recharts' render props; a recharts major can
  move them. Pin the read in one lab file with a test.
- **Agent payload size.** Tables with 50 k rows and charts with 10 k points: snapshots stay
  summaries, `query` pages — never dump the model.

## 6. Open questions for the user

1. **Order.** Table first (it unblocks the swap) or Charts first (smaller, visible a11y win)? Proposed: Table T1–T3, then Charts C1–C2, then the rest.
2. **Grid keyboard in Table.** DS has none. Ship arrow-key cell navigation (`gridFocus`) as an opt-in prop (`keyboardNavigation='grid'`), make it default in the twin (a difference row), or skip it?
3. **Agent text for JSX cells.** Read display columns through a new `meta.agentText(row)` on the column, or only expose accessor columns to agents?
4. **Row actions for agents.** Is "reveal the row, then press its menu item" enough, or do you want a table-level `runRowAction(rowId, label)` action that opens and presses in one step?
5. **`Recipes/DataTable`.** Delete it once the twin lands, or keep it as the minimal "TanStack + behaviors" composition example for consumer agents (`wallarm-ui` skill)?
6. **Recharts point coordinates.** Proposed: compute x/y from our data through recharts' public scale hooks (`useXAxisScale` / `useYAxisScale`, recharts 3.10). OK, or keep pixel positions out entirely and anchor the popover to the plot's edge?
7. **"View as table" fallback for charts.** Wanted (on by default, opt-in, or not at all)?
8. **Keyboard resize in DS terms.** Reorder is already keyboard in DS (dnd-kit `KeyboardSensor`), so the twin keeps it. Keyboard column resize (separator + arrows) is new vs DS. Fine as a non-breaking addition, or should it wait for design review?
