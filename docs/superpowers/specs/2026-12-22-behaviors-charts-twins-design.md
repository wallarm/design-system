# Charts twins on the behaviors chart layers

Date: 2026-12-22, rewritten 2026-12-23 after the user chose the three-layer design over the d3
renderer. Branch `feature/charts-behaviors`, stacked on #640 (no casts), which is stacked on #558
(behaviors). The chart layers this spec builds on are in `git log 3d90caf53..cf244f84f`
(`cf244f84f` made `PartInput.ref` a `Ref<Element>`, updated the skill's `charts.md` and committed
the chart size rows). Record the integrated tip SHA before P0 and verify that `53edf0ee8` and
`cf244f84f` are both ancestors.

This supersedes the earlier version of this file (React SVG plus d3 math in the lab) and the
Charts part of `docs/superpowers/plans/2026-12-09-behaviors-table-charts-roadmap.md`. The parallel
contract is `2026-12-22-behaviors-table-twin-design.md` in this directory. Paths are
repository-relative: `DS` = `packages/design-system/src/components`, `Lab` =
`packages/design-system/src/lab`, `Kit` = `Lab/AgentBuilt`, `B` = `packages/behaviors`,
`Scripts` = `packages/design-system/scripts`.

## Goal, decisions and boundaries

Build lab twins of every DS chart on three behaviors layers, so that the DS charts and any chart DS
lacks are assembled from the same parts:

- **(A) Utilities.** Data utilities turn raw rows or events into a `ChartModel` (B layer 1,
  `collections/chartData.ts`). Layout utilities turn a model, a size and the visible rows into a
  `ChartGeometry` (B layer 2, `primitives/chart/chartLayout.ts`, `chartAxes.ts`) on dependency-free
  geometry (`B/src/geometry`).
- **(B) Primitive and parts.** One `chart` primitive (`definePrimitive`) owns the active point,
  keys, pointer, readout, tooltip anchor, legend and agent surface. Its parts (`createParts` plus
  hand-written SVG mark parts) draw the geometry. A new chart kind is a new layout plus parts; the
  primitive does not change for it.
- **(C) Compounds.** DS-style compound components built only from (B) parts, DS recipes and
  tokens. Consumer code is one utility call plus part JSX: no intrinsic tags, no data
  transformation. Twin stories and new compounds use self-filling parts and no render functions
  (no function children, no render props). The DS render-function props
  (`LineChartTooltipRenderArgs`, `BarChartTooltipRenderArgs`) stay only for API compatibility; no
  new render-function prop is added. The B iteration parts with function children (`ChartRows`,
  `ChartCells`, `ChartTooltipItems`) are for compound authors, not for story bodies.

User decisions this spec implements (not open):

1. Charts get a behaviors layer like components, so arbitrary charts can be assembled.
2. The three layers above, with the APIs as built (section "Layer API").
3. Recharts is dropped. No chart twin, part, layout or test fixture of a twin imports Recharts
   (runtime or types). d3 is not added either: behaviors' own geometry replaces it.
4. No type casts anywhere. Two gates share the scanner `B/scripts/castScan.ts`, docs fences
   included. B's `src/tests/noCasts.test.ts` has a shrink-only `ALLOWED` list of kernel entries
   (`controller.ts`, `source.ts`, `types.ts` bivariance, `agent.ts`, `createParts.tsx`,
   `mount.ts`, `motion/disclosure.ts`, …); it gains no entry, and no chart file may match one.
   The lab gate `Lab/tests/noCasts.test.ts` (`ALLOWED = []`) stays empty. It scans only
   `DIRS = ['src/lab', 'src/recipes']` today, so P2 adds the new DS scripts (`scripts/lab-a11y`,
   `scripts/lab-chart-geometry.ts`, the `size-twins` chart changes) to its `DIRS`, with a test
   that fails when a chart script is outside the scanned set.
5. The `DataChart` kit and the `IncidentLanes` custom chart in `Kit` prove the layers.
   `DataChart`'s final role is open question 1.
6. "View as table" is opt-in: `showDataTable?: boolean`, false by default, disclosure closed when
   on. (Grid keyboard opt-in is the Table twin's decision; a chart plot's arrow keys are the
   chart's own and always on, as built.)

Boundaries: production DS stays unchanged and keeps Recharts until a separately authorized swap.
No new runtime dependency in behaviors (`@floating-ui/dom` stays its only one) or in the DS
published build. No new chart families, no theme, no server fetching, no default-visible data
table, no hand memoization, no Figma URLs.

Done means: every DS chart folder listed below has a complete lab twin under
`Lab/components/<Folder>` that preserves its public compound API and appearance, is built on the
layers, passes the oracle and visual gates, ships API.md, living docs and MIGRATION rows, and the
coverage test's Charts title exclusion is removed. Size, closure, compiler, axe/APG, perf and
no-casts gates are green with the numbers in "Gates".

## Required reading

Root `CLAUDE.md`, `B/CLAUDE.md`, `Lab/README.md`, `API_CONVENTIONS.md`, `DOCS.md`, `MIGRATION.md`,
`.claude/rules/{coding-standards,component-development,charts,metrics,test-id,e2e}.md`,
`docs/test-id-pattern.md`, `docs/metrics/contract.md`, `B/stories/Chart.mdx`,
`B/skills/wallarm-ui/references/charts.md`, every file of `Kit/DataChart` and
`Kit/IncidentLanes`, and each DS chart's barrel, root, context, stories, tests and living doc.
One component or hook per file, private parts included.

## Layer API (as built)

Every export below is `@experimental` and exported from `@wallarm-org/behaviors` (layers 1–2) or
`@wallarm-org/behaviors/react` (layer 3), except where marked internal. Names and signatures are
read from the code at `cf244f84f`; the twins use them as is and change them only through the gaps listed later.

### Geometry (B/src/geometry, rank 1)

| Export | Signature / contract |
| --- | --- |
| `linearScale`, `LinearScale` | value scale with `ticks(count)`; `niceTicks(min, max, count)`, `niceDomain(min, max, count)`, `tickStep`, `extent(values)` (1-2-5 ticks pinned to d3's output) |
| `bandScale`, `pointScale`, `BandScale` | `bandScale(n, range, { paddingInner, paddingOuter })` with `bandwidth`, `center(i)`, `indexAt(px)` |
| `timeScale`, `TimeScale`, `timeTicks`, `timeFloor(ms, unit, utc)`, `timeOffset(ms, unit, n, utc)`, `TimeUnit` | elapsed-time steps up to an hour, calendar steps from a day, local or UTC, DST-tested |
| `linePath`, `areaPath`, `Curve` | `Curve = 'linear' \| 'monotoneX'`; null vertices break the path unless connected |
| `stack`, `Stacked` | `stack(rowCount, columnCount, value, { rows, offset: 'none' \| 'diverging' })`, `min`/`max` |
| `nearestIndex(sorted, x)` | binary search over a sorted array; allocates nothing |

### Data utilities (B/src/collections, rank 1)

`ChartModel` (`chartModel.ts`) is the one source the drawing, keys, readout, tooltip and agent read:

```ts
interface ChartModel {
  shape: 'series' | 'cells';
  rows: readonly ChartRow[];          // { key, label, tone? }
  columns: readonly ChartColumn[];    // { key, label, raw: string | number } (time raw = ms)
  xType: XType;                       // 'category' | 'number' | 'time'
  utc: boolean;
  valueLabel: string;                 // default 'Value'
  locale: string;                     // default 'en-US'
  value(row: number, column: number): number | null;   // null = missing, never 0
  datum(row: number, column: number): unknown;
  formatX(column: number): string;
  formatValue(value: number, row: number): string;
  pointKey(address: ChartAddress): string;             // JSON [rowKey, columnKey]
  addressOf(pointKey: string): ChartAddress | null;
  rowIndex(key: string): number;
}
function tableModel(table: { shape; rows; columns; values: Float64Array; data?; formatValue;
  xType?; utc?; valueLabel?; locale? }): ChartModel;   // a custom utility may call it
```

`chartData.ts` (shared types `Accessor<T, V>`, `SeriesDef<T>`, `SeriesSpec<T>`, `XValue`,
`ModelFormat { xType?, formatX?, formatValue?, valueLabel?, locale?, utc? }`, `TopOptions { n, by?:
'total' | 'max' | 'last', other?: string | false }`, `TimeInterval`):

```ts
rowsToSeries<T>(rows, ModelFormat & { x: Accessor<T, XValue>; series: SeriesSpec<T>; sort?: boolean }): ChartModel;
pivotSeries<T>(rows, ModelFormat & { x; by: Accessor<T, string>; value?; labels?;
  order?: 'total' | 'first-seen' | readonly string[]; fill?: number | null; top?: number | TopOptions }): ChartModel;
bucketByTime<T>(events, ModelFormat & { at: Accessor<T, Date | number | string>; every: TimeInterval;
  value?; by?; label?: string /* 'Events' */; labels?; from?; to?; fill?: number | null; top? }): ChartModel;
rowsToMatrix<T>(rows, ModelFormat & { x; y: Accessor<T, string | number>; value?;
  xOrder?; yOrder?; formatY?; fill?: number | null }): ChartModel;            // shape 'cells'
topN(model, n, Omit<TopOptions, 'n'> & { axis?: 'rows' | 'columns' }): ChartModel; // folds into 'Other', tone 'slate'
timeLabeller(times, { utc?, locale?, step? }): (ms: number) => string;
timeTickLabels(ticks, { utc?, locale? }): string[];  // internal: not exported; use formatTimeTicks
```

Inference (every rule overridable): all-Date or ISO-string x is `time` (a date-only string is a
local midnight, UTC with `utc`), all-number x is `number`, else `category`; a mix is `category`
plus `WDS-B070`. Time and number columns sort ascending, categories keep first-seen order.
Repeated wide x: last wins plus `WDS-B070`; long rows, events and cells sum. Missing (`null`,
`undefined`, `NaN`) stays missing; counts fill 0 (`fill`). Time labels follow what the times are
(midnights or a day apart read `Mar 8`, a month apart `Mar 2026`, else `14:00`, with the date once
they span days). More than 50 000 buckets throws a `RangeError`; an unknown interval unit throws a
`RangeError`. Numeric-string value columns sum as numbers.

`chartNav.ts`: `ChartNavOptions { nav: 'list' | 'grid'; crossBy?: 'order' | 'reverse' | 'value';
flow?: 'horizontal' | 'vertical'; rtl?: boolean }`, `chartMove(...)`, `firstAddress(model, rows)`.
Moves clamp, never wrap, skip missing values; Up/Down cross to a sparse row's nearest column.

### Layout utilities (B/src/primitives/chart, rank 2)

```ts
interface ChartRect { x: number; y: number; width?: number; height?: number }
interface ChartLayout {                              // what the primitive reads
  locate(address: ChartAddress): ChartRect | null;   // tooltip anchor, cursor, readout cell
  pick(x: number, y: number): ChartAddress | null;   // plot-local px, no DOM reads
}
interface ChartTick { value: number; offset: number; label: string }
interface ChartGeometry extends ChartLayout {        // what the marks read; immutable
  readonly width: number; readonly height: number; readonly plot: ChartBox;
  readonly xTicks: readonly ChartTick[]; readonly yTicks: readonly ChartTick[];
  point(address: ChartAddress): { x: number; y: number; y0: number } | null;
  box(address: ChartAddress): ChartBox | null;
  intensity?(address: ChartAddress): number | null;
}
type ChartGeometryBuilder<G extends ChartGeometry = ChartGeometry> =
  (model: ChartModel, size: { width: number; height: number }, rows: readonly number[]) => G;

interface CartesianOptions {
  x?: { scale?: 'band' | 'point' | 'time' | 'linear'; padding?: number /* 0.3 */; ticks?: number;
        format?: (value: string | number | Date) => string };
  y?: { domain?: readonly [number | null, number | null]; zero?: boolean; nice?: boolean;
        ticks?: number /* one per 48px, 2..8 */; format?: (value: number) => string };
  stacked?: boolean | 'diverging';   // true diverges when a stacked value is negative
  grouped?: boolean;                 // bars side by side, the band sliced in the layout
  only?: readonly string[];          // the rows stacked/grouped take; a line over them keeps its value
  snap?: 'column' | 'point';         // default 'point' when stacked or grouped
  margin?: ChartMargin;              // 'auto' | 0 | Partial<{ top; right; bottom; left }>
  charWidth?: number;                // 6: Geist Mono 10px advance
}
interface CartesianGeometry extends ChartGeometry {
  readonly x: ((column: number) => number) & { readonly bandwidth: number };  // bars <= 64px
  readonly y: LinearScale; readonly stack: Stacked | null;
}
cartesianLayout(model, size, rows, options?: CartesianOptions): CartesianGeometry;
interface MatrixGeometry extends ChartGeometry { readonly x: BandScale; readonly y: BandScale;
  intensity(address: ChartAddress): number | null }  // 0.08..1, null when missing
matrixLayout(model, size, rows, { padding? /* 0.08 */, color?: { domain? }, x?: { format? },
  margin?, charWidth? }): MatrixGeometry;

// chartAxes.ts: the blocks every layout, custom ones included, builds its axes from
chartGutters(size, { left?, bottom? }, { margin?, charWidth? }): ChartBox; // top 8, right 8, bottom 20|6, left = widest + 12
thinTicks(labels, step, charWidth = 6): number[];
formatTimeTicks(ticks: readonly Date[], { utc?, locale? }): string[];
fitTicks(ticks, plot, charWidth = 6): T[];          // drops an end tick that would run off the plot
```

x scale inference: `time` x lays out on a time scale (bars 0.8 x the smallest step, domain widened
by half a step), anything else on bands, so lines and bars share column centers. `point` gives
edge-to-edge lines, `linear` a continuous number axis.

### Primitive (B/src/primitives/chart/chartPrimitive.ts)

`chart = definePrimitive({...})`; `ChartApi = ReturnType<typeof chart.config.api>`.

```ts
type ChartReason = 'list-navigation' | 'item-hover' | 'item-press' | 'focus-in' | 'focus-out'
  | 'item-removed' | 'imperative';
interface ChartOptions {
  model: ChartModel; label?: string;
  nav?: 'list' | 'grid';                       // default list for one row, else grid
  crossBy?: 'order' | 'reverse' | 'value'; flow?: 'horizontal' | 'vertical';
  readout?: 'point' | 'column'; positioning?: PositionOptions;
  layout?: ChartLayout | null;                 // another renderer's geometry, or a test's
  active?: ChartAddress | null; defaultActive?: ChartAddress | null;
  onActiveChange?: (active: ChartAddress | null, details: ChangeDetails<ChartReason>) => void;
  hidden?: string[]; defaultHidden?: string[];
  onHiddenChange?: (hidden: string[], details: ChangeDetails<ChartReason>) => void;
  onPointActivate?: (point: ChartPointInfo, details: ChangeDetails<ChartReason>) => void;
  loading?: boolean;
}
```

Slots: `root` (`figure` named by `label`, `aria-busy` while loading), `plot` (the one tab stop:
`grid` or `listbox` with `aria-roledescription="chart"`, `aria-activedescendant`, described by
`summary` and `help`; `img` named "<label>. Loading/No data" when empty), `readout-row`,
`readout` (`gridcell` or `option`, id per address), `summary`, `help`, `series`, `point` (with
`reads`: a move recomputes two points), `cursor`, `tooltip` (`aria-hidden`, `autoPosition`),
`legend` (`group`), `legend-item` (`button`, `aria-pressed`, hover/focus emphasize), `empty`
(`status`). `chartReadout.ts` exports `ChartPointInfo`, `pointInfo`, `pointText`, `columnInfo`,
`columnText`, `chartSummary`, `chartKeyHelp`: one formatter for readout, tooltip and agent.

Agent surface (`chartAgent.ts`): `read` returns `{ shape, nav, columns: { count, from, to },
series (first 20: label, shown, points, missing, min/max/last), moreSeries, active }`. Actions:
`readPoints({ series?, from?, limit? })` (default 20, max 100, `{ rows, total, nextFrom }`),
`showPoint(series, x)` (activates and opens the tooltip without focus), `showSeries(series, on)`.
Labels resolve exactly; missing, ambiguous, hidden or valueless targets throw before any change.

### React parts (B/src/react/parts/chart, rank 3)

Generated (`chartParts.ts`, one `createParts(chart, …)`): `ChartRoot`, `ChartSeries`,
`ChartPoint`, `ChartEmpty`, plus the internal plot/readout/legend/tooltip slots the hand-written
parts render through. Hand-written, one file each:

| Part | Contract |
| --- | --- |
| `ChartPlot` | `layout?: ChartGeometryBuilder`; measures itself (ResizeObserver, rAF-batched), builds the geometry in render, provides it through `ChartGeometryContext`, mirrors it to the store in a layout effect for `pick`/`locate`; renders readout, summary, help |
| `useChartGeometry()` | `ChartGeometry \| null`; throws `WDS-B026` outside a plot; a custom mark narrows by checking fields, never by a cast |
| `ChartSurface` | `svg`, `aria-hidden`, sized from geometry, null until measured |
| `ChartLine`, `ChartArea` | `row`, `curve` (default `'monotoneX'`), `connectNulls`; path through `ChartSeries asChild` |
| `ChartRects` | `row`, `rx`; a `g` of `ChartPoint asChild` rects from `box()`, `fill-opacity` from `intensity` |
| `ChartGrid` | `axis?: 'x' \| 'y' \| 'both'` (default `'y'`) |
| `ChartAxis` | `side: 'bottom' \| 'left'` |
| `ChartCursor`, `ChartMarker` | positioned by `--chart-x/-y` CSS variables: 0 React renders per move |
| `ChartRows` | `all?`, `only?: string \| readonly string[]`, children `(row: ChartRowInfo, i, rows)` with `{ index, position, key, label, tone, hidden }` |
| `ChartCells`, `ChartTooltipItems` | iteration parts for custom tooltips and cell marks |
| `ChartLegend`, `ChartLegendItem`, `ChartTooltip`, `useChartState` | legend toggles, tooltip, store selector |

Mark parts carry attributes only (no handlers, no bind): the plot is the only pointer and key
surface. One named exception, for DS compatibility: the twin's `LineChartLine` forwards the DS path handlers `onClick`, `onMouseEnter` and `onMouseLeave` to
the path through `ChartSeries asChild`. They are pointer-only; a test asserts the plot's `pick`,
active point and tooltip are unaffected by them, and `ANALYTICS_GAPS.md` names
`onPointActivate`/`onEmphasizedChange` as the keyboard and agent equivalents. No other mark gains
a handler.

### Compounds proving the layers (Kit)

`Kit/DataChart`: `DataChart` (`data: ChartModel`, `label`, `stacked`, `x`, `y`, every `ChartRoot`
prop; readout `column` for >1 series, crossBy cells→`order`, stacked→`reverse`, else `value`),
`DataChartPlot` (series→`cartesianLayout` with `arrangeMarks`, cells→`matrixLayout`),
`DataChartGrid`, `DataChartXAxis`, `DataChartYAxis`, `DataChartLine`, `DataChartArea`,
`DataChartBars`, `DataChartCells`, `DataChartCursor`, `DataChartMarker`, `DataChartLegend` and
`DataChartLegendItem` (self-filling), `DataChartTooltip`, `DataChartTooltipTitle`,
`DataChartTooltipRow` (self-filling), `DataChartEmpty`. Bars and areas report their series with
`useDataChartMark` before paint, so the plot stacks or groups exactly those
(`arrangeMarks(stacked, marks): CartesianOptions`). Stories: Line, StackedColumns, Heatmap,
TimeSeries, Mixed, TopTypes, Loading.

`Kit/IncidentLanes`: a range chart no layout covers, built from (A) and (B) only with a lab
`rangeLayout(model, size, rows): ChartGeometry` (lanes on y, a cell spans start to start + value
ms) and parts `IncidentLanes`, `IncidentLanesPlot`, `IncidentLanesGrid`, `IncidentLanesAxis`,
`IncidentLanesBars`, `IncidentLanesTooltip`. It changed nothing in behaviors.

DS recipes added (`packages/design-system/src/recipes/index.ts`): `chartColorRecipe`,
`chartSeriesColor(row)` (tone, else palette by index: blue, brand, green, purple, amber, teal),
`chartPlotClasses`, `chartSurfaceClasses`, `chartGridLineClasses`, `chartTickClasses`,
`chartAxisClasses`, `chartLineClasses`, `chartAreaClasses`, `chartBarClasses`,
`chartCellClasses`, `chartMarkerClasses`, `chartTooltipClasses`, `chartTooltipRowClasses`,
`chartDotClasses`, plus legend and cursor classes.

## Accessibility and agent guarantees

Kept from the built layers and re-asserted on every twin:

- One tab stop per data plot. `grid` (several rows) or `listbox` (one row) with
  `aria-roledescription="chart"`; one active descendant whose id changes per address and whose
  name is the readout. Empty or loading: `role="img"` named "<label>. Loading" / "No data". The
  SVG and the tooltip are `aria-hidden`; nothing inside the SVG is focusable.
- Keys: Left/Right along a row, Up/Down across rows (`crossBy`), Home/End, Ctrl+Home/End,
  PageUp/PageDown, Enter → `onPointActivate`, Escape hides the detail (bubbles when none). RTL
  mirrors; `flow: 'vertical'` swaps the pairs for horizontal bars. Clamp, never wrap, skip missing.
- One formatter: readout = tooltip rows = `readPoints` rows.
- `announce()` only when a series is hidden or shown. No second live region.
- Legend items are native `button`s with `aria-pressed`; hover/focus emphasizes.
- Agent read stays bounded (< 2 KB at 10 000 points); actions throw before a false success.
- Perf: a pointer move within a column costs 0 React renders, 0 layout reads past the cached rect
  and at most 3 style writes (`chart.hover` budget in `B/src/tests/perf/layout.browser.test.tsx`);
  a key press recomputes 2 of 500 points (`Chart.test.tsx`).

This replaces the earlier spec's "no grid role, no aria-activedescendant" model: the built
composite-role readout is the contract. There is no APG chart pattern; the B coverage exemption
`chart: [{ check: 'pattern', why: 'a data chart: no APG chart pattern' }]` stands, and direct key
tests replace it. A manual NVDA and VoiceOver pass over one grid and one listbox twin is required
before the closure phase.

## DS inventory and mapping

DS chart folders (`.claude/rules/charts.md`): `Chart` (frame), `AreaChart`, `BarChart`, `BarList`,
`ColumnChart`, `Funnel`, `HorizontalBarStack`, `LineChart`, `Metric`, `PieChart`. Non-test
source files importing `recharts` (counted with `grep -rl "from 'recharts" <Folder>`, tests
excluded): LineChart 14, BarChart 7, AreaChart 3, ColumnChart 3, PieChart 1, Funnel 1. The frame's
`Chart/internal/ChartTooltipFloat.tsx` imports no Recharts but is coupled to it by contract (its
positioning mirrors Recharts' tooltip), which is why chart-api C1 exists. BarList and
HorizontalBarStack use CSS bars; MetricSparkline is custom SVG.

The DS charts import from each other, and the twins mirror that. Allowed cross-family edges:
AreaChart, ColumnChart and BarChart import the LineChart twin's context, `Legend`, `LegendItem`,
`Grid`, `Empty`, `HoverPopoverDot`, `useLineChartActiveKey` and classes (DS ColumnChart is "built
on the LineChart contexts, so LineChartLegend/Grid/YAxis/Tooltip compose inside it"); Metric
imports the LineChart hover popover (`LineChartHoverPopover`, `LineChartHoverPopoverTimestamp`)
and `LineChart/constants`. Every family may import the `Chart` frame. Every other cross-family
edge is forbidden and fails `check:closure`.

Children-driven charts (decision, not open): BarList and Funnel have no data prop. BarList takes
`max` and `BarListItem` children (`value`, `selected`, label and value parts); Funnel takes
`FunnelStep` children (`name: ReactNode`, `value`, `caption`, `delta`, `onClick`). Each item or
step registers `{ key, label, value }` in a layout effect (the `useDataChartMark` pattern, before
paint, key from `useId`, removed on unmount), and the root builds the model with `tableModel`
(`shape: 'series'`, one row, a column per item in child order). A ReactNode label needs text for
the readout and agent: the item or step takes `textValue?: string` (alias `agentLabel`), falling
back to the label when it is a string; a non-string label without `textValue` raises a dev
warning and reads as "Item N". Never stringify JSX.

| DS folder | Model (A) | Layout (A) | Parts (B) | Built today | To build (gap ids) |
| --- | --- | --- | --- | --- | --- |
| Chart | none (frame) | none | none | recipes for tooltip/dot | frame parts reuse DS markup; `ChartDelta`, hover card, `useChartTimeFormatters`, `formatChart*`, `withTimezoneChip` |
| LineChart | `rowsToSeries(data, { x: xKey, series })` | `cartesianLayout`, `x.scale: 'point'` | Line, Area (shadow), Grid, Axis, Cursor, Marker, Legend, Tooltip | all marks, legend, tooltip, hide | G1 y-domain strings, G2 x-axis density, G3 range band, G4 zoom, G5 sync, G6 controlled emphasis, G11 motion |
| AreaChart | as Line | `cartesianLayout` `stacked` for `variant='stacked'` | Area, Line | stack (diverging), areas | G4 zoom, G5 sync, G6, G10 gradient fill, G11 |
| ColumnChart | `rowsToSeries` | `cartesianLayout` `stacked` | Rects | stack, band, 64px cap | G7 bar width/corners, G6, G11 |
| BarChart | `rowsToSeries` | horizontal cartesian | Rects, Axis | keys (`flow: 'vertical'`) | G8 orientation, G7, G6, G11 |
| PieChart | `rowsToSeries(data, { x: 'name', series: ['value'] })` (one row, a column a slice) | radial | none yet | keys (list), legend | G9 arc layout + `ChartArc`, G6 selection, G11 sweep |
| HorizontalBarStack | as Pie | share (one row, proportional) | Rects | Rects | G12 share layout, G6 selection |
| BarList | `tableModel` from registered `BarListItem` children (one row, a column per item, label from `textValue`/string label) | share per row, against `max` | Rects | Rects | G12, G13 HTML rows; reorder/add test |
| Funnel | `tableModel` from registered `FunnelStep` children (one row, a column per step, `textValue` for ReactNode `name`) | funnel ribbon (cast-free port of `funnelGeometry`) | path mark | none | G14 funnel layout (port), G13; reorder/add test |
| Metric (Sparkline) | `rowsToSeries(points, { x: 'x', series: ['value'] })` | `cartesianLayout`, `margin: 0`, `x.scale: 'point'`, `y.zero: false` | Line, Area | all | G15 fixed logical size; static Metric parts unchanged |

`BulkBar` is not a chart (a selection summary) and is out of scope.

### Gaps: what the layers still need

Each gap lands with its own tests, TSDoc, docs and size update; no gap adds a dependency or a
cast. Layer and owner are fixed; signatures are the starting contract.

| Id | Layer | Change | Acceptance |
| --- | --- | --- | --- |
| G1 | C (DS twin) | `y.domain` accepts DS domain forms (`'auto'`, `'dataMin'`, `'dataMax'`, `'dataMin - 10'`, numbers) through a restricted parser in the DS twin that resolves to `[number \| null, number \| null]` before calling the layout; no eval | DS YAxis domain fixtures resolve to the same ticks |
| G2 | A layout | `x.ticks`/`thinTicks` driven by DS density (64/32/16 px min gap) and `interval` variants; the twin maps DS props to options | DS tick fixtures match at 320/640/960 |
| G3 | C (DS twin) | `LineChartRange` as a mark over `CartesianGeometry`: a clip band from x(from) to x(to) plus the in-range stroke copy, on a cast-free port of DS `rangeGeometry` (`Chart/lib/rangeGeometry.ts`, no `(xs[i - 1] as number)`) | ported `rangeGeometry` test and range oracles pass with the same expected outputs |
| G4 | B primitive | Zoom: pending inclusive index range `{ from, to }` in state, pointer drag on the plot, `zoomTo(fromX, toX)` and `resetZoom()` agent actions, keyboard endpoints (`zoom-start`, `zoom-end` slots as separators: `aria-valuenow` index, `aria-valuetext` formatted x; arrows one, Shift ten, Home/End, never crossing) | DS two-phase zoom contract: confirm calls `onZoomChange` once, Escape cancels; agent `zoomTo` verified |
| G5 | C (DS twin) | Sync: lab registry keyed by `syncId` drives each chart's controlled `active` (`index`, `value` or the DS callback form through a local structural `ChartSyncMethod`); source guard against echo; never moves DOM focus | DS sync scenarios; differing lengths |
| G6 | B primitive | Controlled emphasis and selection: `emphasized`/`onEmphasizedChange` (DS `activeKey`, `activeName`) and `selected?: string[]`, `onSelectedChange` (DS `selectedNames`, emphasis not filtering), `legend` mode `'visibility' \| 'selection'`; agent `selectSeries(series, on)` only when selection is on | Old callbacks keep their arity and fire once; totals never recomputed by selection |
| G7 | A layout | `CartesianOptions.bar?: { width?: number \| ((band) => number); radius?: number \| 'top' }`; DS `resolveColumnWidth` feeds `width`; `ChartRects` gains `corners?: 'all' \| 'end'` drawing a path for the stack's end segment | `resolveColumnWidth` oracle; corner fixtures |
| G8 | A layout | `CartesianOptions.orientation?: 'vertical' \| 'horizontal'`: category on y, value on x; `ChartAxis` reads which axis carries categories | DS BarChart geometry fixtures; `flow: 'vertical'` keys |
| G9 | A geometry + layout, B part | `arcPath({ inner, outer, start, end, corner, padAngle })` in geometry; `pieLayout(model, size, rows, { inner?, outer?, padAngle?, corner?, startAngle? }): PieGeometry` with `arc(address)` and `pick` by angle/radius; `ChartArc` part (`row`, `ChartPoint asChild` path per slice) | DS defaults 120/60/48, corner 2, pad 2°; angles within 0.1° of DS capture; focus anchor mid-angle/mid-radius |
| G10 | C (DS twin) | Area gradient as a DS part rendering `<defs>` inside `ChartSurface` by id from `useId`; marks reference it through a class | screenshot parity light/dark |
| G11 | C (DS twin) | Motion: 400ms ease-out fade on owned groups, Pie sweep, Funnel step delays, all through tokens and CSS; `prefers-reduced-motion` disables | reduced-motion scenario; static charts schedule no frames |
| G12 | A layout | `shareLayout(model, size, rows, { max?, gap?, orientation? }): ChartGeometry`: proportional boxes along one axis (HorizontalBarStack: one row; BarList: a row a bar against `max`) | DS proportions and sanitation (negative/zero dropped) |
| G13 | C (DS twin) | HTML rows: BarList and Funnel labels, values and steps stay HTML beside the SVG bars; their actionable rows stay native buttons (metrics contract: analytics lands on the real interactive node). The plot is mounted only where DS has a chart surface; see "List charts" below | native button forwarding tests |
| G14 | A layout (lab) | `funnelLayout` wraps a cast-free port of `funnelGeometry` (same exact cubic paths, two-column and skeleton; `count as 2 \| 3 \| 4 \| 5 \| 6` replaced by a narrowing guard) as a `ChartGeometry`; stays lab-local until a second chart needs it | ported `funnelGeometry` oracle exact |
| G15 | B part | `ChartPlot` `size?: { width; height }`: a fixed logical size (sparkline `0 0 (n-1) 48`) with the surface's `viewBox` and `preserveAspectRatio="none"`; pointer maps through the measured rect | `Metric.test.tsx` viewBox and path assertions exact |
| G16 | C (DS twin) | `Curve` stays `'linear' \| 'monotoneX'` (DS offers `'linear' \| 'monotone'`): map, no new curves | Line/sparkline path fixtures |
| G17 | A layout | Explicit tick values: `CartesianOptions.x.values?` / `y.values?: readonly (number \| string)[]` (DS `ticks`) bypass tick generation; `fitTicks` still drops end ticks that run off | DS explicit-ticks fixtures match |
| G18 | C (DS twin) | BarChart row totals: `BarChartBody total?: 'end' \| 'start' \| false` renders an HTML total column beside the plot from the model's row sums, never inside the SVG | DS total fixtures (placement, hidden series excluded) |

List charts (decision, not open): BarList and Funnel keep the DS list semantics, one native
button per actionable row or step with roving arrows, because the DS already exposes those as
controls and the analytics contract needs the real node. They use layer A (model, `shareLayout`,
`funnelLayout`) and the parts for drawing, and `ChartRoot` for the model, agent read and
`showDataTable`, but no `ChartPlot` tab stop. Acceptance for both: reordering, adding or removing
children updates the model, the readout and the agent read in the same commit. HorizontalBarStack
and Pie are plots (`nav: 'list'`). HorizontalBarStack maps `onPointActivate` to its DS `onSelect`
(arity kept). Pie has no `onSelect` (only `activeName`, `onActiveNameChange`, `selectedNames`):
its `onPointActivate` maps to nothing in the DS API and stays reachable only through the
additive `onPointActivate` prop on the twin root (a pie-chart-api row).

### DS prop coverage

Every public prop of every root and sub-part maps to an option, a twin computation or a named
gap. `Chart/Chart.api.test.tsx` holds one fixture per folder that sets every prop and compiles;
each prop below has a behavior test in the twin's `.ds.test.tsx` or `.scenarios.test.tsx`.
Unlisted props (`className`, `ref`, `children`, `data-*`, `aria-*`, test ids) forward to the
part's root node as today.

| Part · prop | Maps to |
| --- | --- |
| `LineChartBody`, `AreaChartBody`, `ColumnChartBody`, `BarChartBody` · `height` | plot height (the `ChartPlot` container style via a recipe class plus the measured size) |
| `BarChartBody` · `total` (`'end' \| 'start' \| false`) | G18 HTML total column |
| `LineChartXAxis` · `tickFormatter(value, index)` | computed in the twin: index = position in the visible tick list, passed through `x.format` per tick |
| `LineChartXAxis` · `ticks` | G17 `x.values` |
| `LineChartXAxis` · `tickCount` | `x.ticks` |
| `LineChartXAxis` · `minTickGap`, `density`, `interval` | G2: min gap feeds `thinTicks`; `density` 64/32/16 px; `interval` variants map to a step |
| `LineChartXAxis` · `domain` | G1 parser on the x axis (number type only) |
| `LineChartXAxis` · `padding` (`{ left, right } \| 'gap' \| 'no-gap'`) | `margin.left/right` added inside the plot; `'gap'` → `x.scale: 'band'`, `'no-gap'` → `'point'` |
| `LineChartXAxis` · `type: 'category' \| 'number'` | `x.scale: 'band'`/`'point'` vs `'linear'` |
| `LineChartXAxis` · `hideTicks`, `axisLine` | `ChartAxis` tick-line and axis-line toggles (recipe classes, no layout change) |
| `LineChartYAxis` · `tickFormatter(value, index)`, `tickCount`, `ticks`, `domain` | twin index formatter, `y.ticks`, G17 `y.values`, G1 |
| `LineChartYAxis` · `padding: { top, bottom }`, `width` | `margin.top/bottom`, `margin.left` |
| `LineChartYAxis` · `hideTicks` | `ChartAxis` toggle |
| `LineChartLine` · `curve`, `connectNulls` | G16 map, `connectNulls` |
| `LineChartLine` · `strokeWidth`, `shadow` | path attribute; the DS shadow area as a second `ChartArea` with the shadow recipe |
| `LineChartLine` · `onClick`, `onMouseEnter`, `onMouseLeave` | forwarded to the path (the named exception in "React parts") |
| `LineChartLine`, `AreaChartArea`, `PieChartDonut` · `disableAnimation` | G11 off for that mark |
| `AreaChartArea` · `curve`, `connectNulls`, `strokeWidth` | as for the line |
| `PieChartDonut` · `inactiveOpacity` | opacity of non-emphasized slices under G6 emphasis |
| `FunnelProps` · `color`, `start` | ribbon recipe color; `start` passed to the ported `funnelGeometry` |
| `HorizontalBarStack` · `legend`, `total` | legend parts rendered or not; `total` replaces the model sum as the share denominator (G12 `max`) |
| `BarListSkeleton`, `FunnelSkeleton`, `HorizontalBarStackSkeleton`, `MetricSkeleton` | ported as static parts (no plot, no model), same props and markup, test ids instead of `data-slot` |

## Twin structure and public API

Twins live in `Lab/components/<Folder>`, one per DS folder above. At a folder's completion its
`index.ts` exports every current DS name and its Props/data types (for example LineChart:
`LineChart`, `LineChartBody`, `LineChartEmpty`, `LineChartGrid`, `LineChartLegend`,
`LineChartLegendItem`, `LineChartLine`, `LineChartRange`, `LineChartTooltip`,
`LineChartTooltipRow`, `LineChartXAxis`, `LineChartYAxis`, the `LineChartHoverPopover*` and
`LineChartZoom*` families, `LineChartDatum`, `LineChartSeries`, `LineChartZoomRange`,
`LineChartLegendOrientation`, `LineChartXAxisDensity`, `LineChartTooltipRenderArgs`; PieChart:
`PieChart`, `PieChartDonut`, `PieChartCenter*`, `PieChartLegend*`, `PieChartSkeleton`,
`LegendDot`, `PieChartDatum`, `PieChartLegendPercentVariant`; Metric: all `Metric*` parts and the
`MetricSparkline*` types). No umbrella barrel. Preserve generics, required props, defaults, slot
composition and callback arity. `Chart/Chart.api.test.tsx` compiles consumer fixtures against
each barrel.

Each DS compound is a thin mapping over the layers:

- A data-prop root builds the model with one data utility from the DS props (`data`, `xKey`,
  `series`); a children-driven root (BarList, Funnel) builds it with `tableModel` from registered
  children (see "Children-driven charts"). Both render `ChartRoot` with the DS defaults. DS props
  map to options per the table below (`filteredKeys` → `hidden` on Line/Area, `activeKey` → G6
  `emphasized` on Line/Area, `activeName` → G6 `emphasized` on Pie/HorizontalBarStack,
  `selectedNames` → G6 `selected`, `syncId` → G5).
- `<Name>Body` is the `ChartPlot` (the focus owner) plus `ChartSurface`; DS-exported axis, grid,
  line, area, stack and legend parts are the corresponding behaviors parts plus recipes.
- Tooltip and hover popover parts render inside `ChartTooltip`; DS render-function tooltip props
  (`LineChartTooltipRenderArgs`, `BarChartTooltipRenderArgs`) stay supported by calling them
  with args built from `ChartPointInfo`/`columnInfo`.
- Shared lab code: `Chart/chartContext.ts`, `Chart/types.ts`, `Chart/lib/chartSync.ts` (G5),
  `Chart/lib/domainParser.ts` (G1), `Chart/lib/chartSyncTypes.ts`. Chart-local code stays local.
- ReactNode formatters (`MetricSparkline` `formatX`/`formatValue`) keep rendering in the visible
  tooltip; the readout and agent need text, so the twin adds `agentLabel?`/`formatText?`
  (string) and falls back to the model's own formatter. Never stringify JSX.

Additive public fields (repeated in each API.md):

- `showDataTable?: boolean` on every data root and MetricSparkline; false by default; a plain
  captioned native table in a closed disclosure, 100 rows a page (`Chart/internal/ChartDataTable.tsx`).
- `defaultFilteredKeys`, `onFilteredKeysChange(keys, details)` on Line/Area (which already have
  `filteredKeys`); the full triad `filteredKeys`, `defaultFilteredKeys`,
  `onFilteredKeysChange(keys, details)` on Column/Bar, whose DS roots have none (their DS legend
  filters through the composed LineChart legend context, which the triad now drives);
  `defaultSelectedNames`, `onSelectedNamesChange(names, details)` on Pie/HorizontalBarStack.
- `onPointActivate` on the Pie root (DS Pie has no click callback).
- `textValue?: string` (alias `agentLabel`) on `BarListItem` and `FunnelStep`.
- `LineChartZoomStart`, `LineChartZoomEnd`: keyboard endpoints during a pending zoom (G4).
- The agent surface (built actions plus G4/G6 ones) on every data root.

Not supported anymore (MIGRATION rows): foreign Recharts children inside a Body, Recharts class
selectors, `recharts-*` DOM, and synchronization with external Recharts instances.

## Oracle approach

Recharts markup is not the visual oracle. The oracle is what DS renders and tests:

1. **DS unit tests copied as `.ds.test.tsx`** beside each twin, importing the twin. Allowed
   adaptations (harness, selector, sizing) are listed in `Lab/components/Chart/tests/oracle-adaptations.md`;
   no assertion disappears or weakens. `Chart/Chart.oracle-manifest.test.ts` checks every DS test
   title is accounted for.

   DS helpers are never imported from a twin and never copied as is: each is a "same outputs,
   cast-free port" into `Lab/components/<Folder>/lib`, free of Recharts types, recorded in
   `oracle-adaptations.md`, and scanned by the lab no-casts gate. A twin test never imports
   Recharts.

   | DS oracle | Handling | Phase |
   | --- | --- | --- |
   | `LineChart/LineChartRange.test.tsx` | ResponsiveContainer mock → plot size fixture 800x160 | P5 |
   | `LineChart/LineChartRange.integration.test.tsx` | Recharts Tooltip mock → real twin hover through `showPoint`; clip rects and stroke copy unchanged | P5 |
   | `LineChart/lib/dropEdgeGridLines.test.ts` | cast-free port: the helper re-expressed over `ChartTick[]` (no `recharts/types/cartesian/CartesianGrid`, no `as unknown as ReactElement<SVGElement>`); the test ported with the same expected outputs and no Recharts types | P5 |
   | `LineChart/lib/rangeGeometry.test.ts` | cast-free port (`(xs[i - 1] as number)` replaced by a guard); same expected outputs | P5 |
   | `ColumnChart/lib/resolveColumnWidth.test.ts` | pure, cast-free and Recharts-free: copied with the same outputs (comments mentioning Recharts reworded) | P5 |
   | `HorizontalBarStack/HorizontalBarStack.test.tsx` | a header `data-slot` query → test id; same assertions | P3 |
   | `Metric/Metric.test.tsx` | viewBox and path assertions exact (G15); skeleton `data-slot` → test ids | P6 |
   | `Funnel/Funnel.test.tsx` | ResponsiveContainer mock → 240x172 size fixture; `svg.recharts-surface` → ribbon test id | P3 |
   | `Funnel/lib/funnelGeometry.test.ts` | cast-free port (`count as 2 \| 3 \| 4 \| 5 \| 6` replaced by a narrowing guard); exact same outputs | P3 |

2. **DS geometry capture.** `Scripts/lab-chart-geometry.ts` reads the real DS render of fixed
   stories (test-only selectors in `Scripts/lab-a11y/chart-oracle-selectors.ts`) into
   `Lab/components/Chart/tests/fixtures/ds-chart-geometry.json`: tick values/text/offsets, path
   vertices, rects, arc angles, clips, with source SHA, Recharts version, viewport and fonts.
   Captured once from DS, hand-reviewed, never computed with the new layouts. Tests compare ticks
   exactly, coordinates within 0.5px, arc angles within 0.1°; Funnel, sparkline and range stay
   exact. Paths compare by parsed vertices, not strings.
3. **Screenshots.** `Scripts/lab-a11y/charts-look.mjs` plus the typed registry
   `Scripts/lab-a11y/charts.visual.ts`, run inside `lab:a11y` against served lab Storybook: the DS
   and lab halves at 320/640/960 px, light and dark, default/hover/focus/selected/empty/narrow.
   pixelmatch threshold 0.15, differing ratio ≤ 0.5% per crop, bounds within 1 CSS px. Failure
   saves expected/actual/diff. Needs devDependencies `pixelmatch` 5.3.0 and `pngjs` 6.0.0 (both
   already in the lockfile). No masking of axes, text, data or tooltip. The DS has no keyboard
   focus: the focus state compares to the DS hover readout, the ring asserted separately.
4. **E2E scenarios.** Each `DS/<Folder>/<Folder>.e2e.ts` supplies titles; nonvisual ones mirror in
   `<Folder>.scenarios.test.tsx`, layout-dependent ones register in
   `Scripts/lab-a11y/charts.scenarios.ts` with `why: 'browser'`.

Where the built layers and a DS capture disagree (gutters, `charWidth` estimate vs Recharts'
measured labels, 64px bar cap), the DS capture wins: the twin passes options (`margin`,
`charWidth`, G7 `bar.width`) until the geometry matches. A layout default changes only if the
Kit stories still pass their own pinned-pixel tests.

## Exemptions

Narrow and named; none is a blanket entry.

| Where | Entry | Why |
| --- | --- | --- |
| `B/src/tests/coverageExemptions.ts` | `chart: pattern` (exists) | no APG chart pattern; direct key tests cover it |
| `Lab/tests/coverageExemptions.ts` | browser-only scenario titles per chart, each backed by a `charts.scenarios.ts` registration | layout needs a real browser |
| `Lab/tests/coverage.test.ts` | look check accepts a chart registered in `charts.visual.ts` instead of `lookParity` | chart DOM differs by design; screenshots are the look gate. A regression test fails when a registration is removed |
| `Scripts/lab-a11y/accepted.ts` | ARIA differences observed for the new plot/legend/disclosure semantics | deliberate semantics; an extra axe violation is never accepted |
| `noCasts` allowlists | none added: B's shrink-only list gains no entry, the lab list stays `[]` | decision 4 |
| `PENDING_TWINS` | none | a folder's barrel lands complete, or not at all |

## Phases

Each phase is a reviewable PR with source, tests and docs. A twin's `index.ts` lands only when the
whole twin passes. B gaps land before the twin that needs them. Order: P0, P1, P2; then P3 and
P4 in any order; P5 (LineChart first, then Area, Column, Bar, because those import LineChart
parts); P6 after P5's LineChart (Metric imports the LineChart hover popover); P7 after P5; P8
after all. Every behaviors change, G2 and G4 included, lands in P1 with P1's B acceptance; no
later phase edits `packages/behaviors`.

| Phase | Scope | Acceptance criteria |
| --- | --- | --- |
| P0 Baseline | Record the integrated tip SHA and check `53edf0ee8` and `cf244f84f` are ancestors. The chart size rows are already committed (`react/chart` 21,035, `react ChartRoot` 15,714 in `B/size-budget.json`); nothing to update. | B and L gates green on the baseline (the P2-created L entries excepted); no file changes |
| P1 Layer gaps | G2, G4, G6, G7, G8, G9, G12, G15, G17 in behaviors (G4 zoom: state, `zoom-start`/`zoom-end` slots, `zoomTo`/`resetZoom` agent actions, pointer drag; G2 density in `thinTicks`); docs (`Chart.mdx`, generated docs rebuilt), skill route update, a Kit story per new layout (Pie via `pieLayout`, a horizontal bar, a share bar) | Pinned-pixel unit tests per layout; primitive tests for controlled emphasis/selection (cancel, controlled refusal, no callback on echo); agent `selectSeries` refusal/idempotence; zoom two-phase contract (confirm once, Escape cancels, endpoints never cross) and agent `zoomTo` refusals; perf `chart.hover` unchanged; B size within budget plus measured new rows; `CLOSURE` probes for `ChartLine`, `ChartArc` and the zoom slots; `docs:check` with regenerated docs; `git diff` touches no DS component |
| P2 Frame and infra | Lab `Chart` frame twin (`Chart`, `ChartHeader`, `ChartTitle`, `ChartActions`, `ChartEmpty`, private hover card and delta, `useChartTimeFormatters`, `formatChart*` re-exports, `withTimezoneChip`), shared contexts/types, `Chart.dependencies.test.ts`, oracle manifest, geometry capture, visual runner and registry, coverage look alternative, devDependencies, chart scripts added to the lab no-casts `DIRS`, `check-closure.ts` CASES for the frame | Frame scenarios and screenshots green; DS geometry fixture committed before any drawing twin; removing a visual registration fails coverage; a chart script outside the scanned `DIRS` fails the lab no-casts gate |
| P3 Simple bars and Funnel | HorizontalBarStack (plot, `shareLayout`, selection), BarList (list chart, registered children, HTML rows, `shareLayout`), Funnel (list chart, registered steps, `funnelLayout`), their skeletons | Proportions, sanitation, `selectedNames`/`onSelect` arity, native button forwarding, ported `funnelGeometry` exact; reordering/adding/removing children updates model, readout and agent read; `textValue` for ReactNode names; all own scenarios; screenshots |
| P4 Pie | PieChart on `pieLayout` and `ChartArc`, center and legend parts, sweep (G11) | Angles within 0.1°, plural rules, legend emphasis via G6, reduced motion |
| P5 Cartesian | LineChart (G1 parser, G2/G4 mapped from P1, G3, G6, G16, G17, path handlers), then AreaChart (G10), ColumnChart (G7), BarChart (G8, G18) | Entire Line API usable when its barrel appears, zoom included; all Range and column-width oracles; stacked/negative/missing fixtures; screenshots |
| P6 Metric | Whole Metric folder including MetricSparkline (G15) | `Metric.ds.test.tsx` passes whole; pointer and keyboard detail; static Metric unchanged |
| P7 Sync | G5 for Line/Area | Index/value/callback sync among twins, no echo, no focus steal, differing lengths |
| P8 Fallback and closure | `showDataTable` on every root, agent integration tests, API.md and living docs, MIGRATION sections, `Chart/Overview.stories.tsx`, remove the Charts title exclusion, final size measurement, manual NVDA/VoiceOver pass, a11y-parity report | All folders discovered and complete; budgets met; no Recharts or d3 reachable from any twin |

`check-closure.ts` has no chart CASES today. Each phase adds `[names, from, forbidden]` entries
(`component(...)` matches a component name in the bundle, `primitive(...)` a primitive):

| Phase | CASES added |
| --- | --- |
| P2 | `Chart, ChartHeader, ChartTitle` from `Lab/Chart`: forbid `primitive('chart')`, `component('LineChartBody')` |
| P3 | `HorizontalBarStack`: forbid `component('LineChartBody')`, `component('PieChartDonut')`; `BarList, BarListItem`: forbid `primitive('chart')` plot slots (`ChartPlot`), `component('FunnelStep')`; `Funnel, FunnelStep`: forbid `component('BarListItem')`, `component('LineChartBody')` |
| P4 | `PieChart, PieChartDonut`: forbid `component('LineChartBody')`, `component('HorizontalBarStack')` |
| P5 | `LineChart, LineChartBody`: forbid `component('AreaChartArea')`, `component('ColumnChartBody')`, `component('BarChartBody')`, `component('PieChartDonut')`; `AreaChart`, `ColumnChart`, `BarChart`: each forbids the other two and `component('PieChartDonut')` (LineChart parts allowed) |
| P6 | `Metric, MetricSparkline`: forbid `component('LineChartBody')`, `component('LineChartXAxis')` (only the hover popover and constants allowed); `MetricValue` (static): forbid `primitive('chart')` |

Per-twin acceptance (every phase that lands a twin):

- Every DS export name and Props type present; `Chart.api.test.tsx` compiles.
- Consumer story bodies mirror the DS stories (lab-ds-halves), use only twin parts: no intrinsic
  tags, no local JSX components, overlays and fallbacks start closed.
- `checkComponent` (names, test ids, analytics forwarding, conventions, server render, direction)
  passes; `data-testid` cascade by `TestIdProvider`/`useTestId`; tests locate by test id.
- One tab stop per plot; keys, readout = tooltip = agent text; agent read bounded; actions refuse
  atomically.
- No import of Recharts, Ark/Zag, d3 or date libraries from any non-test source of the folder
  (`Chart.dependencies.test.ts` walks the import graph with type-only edges counted).
- No casts (both gates), React Compiler audit clean, no hand memoization.

## Gates

Run before each commit; never watch mode. Run independent checks in parallel. Entries created in
P2 (`scripts/lab-a11y/charts.visual.test.ts`, `chart-size-budgets.json` in `size:twins`,
`Chart.oracle-manifest.test.ts`, the chart `check:closure` CASES) apply from P2 on; P0 and P1 run
the rest.

- **B** (in `packages/behaviors`): `npx rstest run` (includes `noCasts.test.ts`, coverage,
  docs snippets, size-budget unit), typecheck, changed-file `pnpm biome check`; then build,
  `check:types`, `compiler:audit`, `docs:check`, `size`; `check:packed` at P8.
- **L** (in `packages/design-system`, after B build): `npx rstest run src/lab src/patternBaseline.test.tsx`
  (includes `Lab/tests/noCasts.test.ts`), `npx rstest run scripts/metadata/__tests__`,
  `npx rstest run scripts/lab-a11y/charts.visual.test.ts`, typecheck, `compiler:audit`,
  `check:closure`, `size:twins`, DS build then `check:no-lab` and
  `npx rstest run scripts/check-no-lab.test.ts`; `pnpm exec tsx scripts/lab-ds-halves.ts --check`.
- **P** (perf, real browser): `pnpm --filter @wallarm-org/behaviors test:browser`. `chart.hover`
  stays at reads 0, writes ≤ 3, frames 0 for 50 moves over a line chart; add a twin-level case
  for StackedColumns (≤ 2 `ChartPoint` renders a move) and Pie (≤ 2).
- **A** (axe/ARIA/APG): serve B Storybook on 6008 and lab Storybook on 6007, wait for HTTP
  readiness, run `STORYBOOK_URL=http://localhost:6007 pnpm --filter @wallarm-org/design-system lab:a11y <completed folders>`
  (axe, ARIA snapshots, keys, screenshots, geometry scenarios) and
  `STORYBOOK_URL=http://localhost:6008 node scripts/check-axe.mjs packages/behaviors/stories --root packages/behaviors`.
  APG checks apply to the native/toggle buttons, disclosure and zoom separators individually.
  Exit 3 is missing infrastructure, not success.

## Size budgets

DS bundles, measured 2026-12-22 with `Scripts/size-twins.ts` helpers (namespace page per DS
barrel, React Compiler on, React and Floating UI external, gzip). Ceilings are per completed twin
in `Scripts/chart-size-budgets.json`; `size-twins.ts` fails a discovered completed chart over its
ceiling and prints headroom.

| Folder | DS gzip bytes | Twin ceiling |
| --- | ---: | ---: |
| Chart | 19,334 | 30,000 |
| LineChart | 131,089 | 60,000 |
| AreaChart | 95,628 | 55,000 |
| ColumnChart | 98,430 | 55,000 |
| BarChart | 118,083 | 60,000 |
| PieChart | 97,334 | 50,000 |
| Funnel | 121,734 | 55,000 |
| Metric | 25,927 | 38,000 |
| HorizontalBarStack | 31,155 | 38,000 |
| BarList | 12,753 | 28,000 |

The earlier 16.7 kB d3 math envelope no longer applies: the twins reuse behaviors' geometry, which
the chart parts already carry. At P8 the six Recharts-backed families must each be ≤ 70% of their
then-current DS bundle; re-measure DS on the final baseline and investigate, never raise a
ceiling silently. Small CSS/custom-SVG charts may grow for keyboard and agent features; the table
shows that cost.

Behaviors: entries and `react/<folder>` rows within 3%, single-export probes within 2%
(`B/scripts/size.ts`). The committed rows at `cf244f84f` are `react/chart` 21,035 B and
`react ChartRoot` 15,714 B gzip (createParts baseline plus the chart contracts: tooltip
`autoPosition`, `chartNav`, agent, readout, announce, paintStyle). `ChartRoot` must not bundle the
`popover` or `tooltip` primitives (`CLOSURE`). Target for
the mark parts on top of the plot: ≤ 6 kB gzip. P1 adds `CLOSURE` probes for `ChartLine` and
`ChartArc` (no unrelated primitive) and measured rows for every new export; `--update` writes
measured numbers, never padded ones. DS `check:closure` proves a chart twin imports no chart
family outside the allowed edges ("DS inventory and mapping"), through the CASES in "Phases".
Generated doc pages stay ≤ 15,000 bytes and `llms.txt` ≤ 6,000.

## Migration rows

Append each section to `Lab/MIGRATION.md`. They plan the swap; they do not change production DS.
Consumer counts are not surveyed. Each breaking component gets a report-only migrator migration at
the swap; optional new props need none.

## chart-api (Chart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts tooltip portal and styles → `ChartTooltip` with `autoPosition`; frame classes kept | report selectors on the internal tooltip | not surveyed |

## line-chart-api (LineChart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts SVG and `recharts-*` classes → behaviors parts (`ChartSurface`, `ChartLine`, `ChartAxis`, …); same data and callbacks | report `recharts-*` selectors and DOM refs | not surveyed |
| C2 | Unfocusable plot → one tab stop (`grid`/`listbox`, `aria-activedescendant` readout); legend div → native toggle button | report tab order and ref/event types | not surveyed |
| C3 | Recharts sync bus → twin sync registry; `syncId` and index/value/callback forms kept among twins | report mixed twin/Recharts sync; replace siblings together | not surveyed |
| C4 | Pointer zoom → same contract plus keyboard endpoints (`LineChartZoomStart`/`End`) and agent `zoomTo`/`resetZoom` | none; additive | new API |
| C5 | `filteredKeys` only → controlled/uncontrolled triad, agent actions, opt-in `showDataTable` | none; additive | new API |
| C6 | Foreign Recharts children inside `LineChartBody` → twin parts or compositions of them | report Recharts imports used under Body | not surveyed |

## area-chart-api (AreaChart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts area/stack SVG → `ChartArea` over `cartesianLayout` (diverging stack for signed data); same variants | report renderer selectors | not surveyed |
| C2 | Unfocusable plot and div legend → one tab stop and native toggles; twin-only sync; additive zoom keys, filter triad, fallback, agent | report refs, tab order, mixed Recharts sync | not surveyed |
| C3 | Foreign Recharts children under Body → twin parts | report Recharts imports | not surveyed |

## column-chart-api (ColumnChart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts bars → `ChartRects` with `resolveColumnWidth` widths and end-segment corners; reversed stack order kept | report `recharts-*` selectors | not surveyed |
| C2 | Unfocusable plot → one tab stop; native legend toggles; additive filter triad, fallback, agent | report refs and tab order | not surveyed |
| C3 | Foreign Recharts children under Body → twin parts | report Recharts imports | not surveyed |

## bar-chart-api (BarChart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts horizontal plot → horizontal `cartesianLayout` and `ChartRects` | report renderer DOM | not surveyed |
| C2 | Unfocusable plot → one tab stop (Up/Down category, Left/Right series); additive filter triad, fallback, agent; no new sync or zoom | report tab order and ref types | not surveyed |
| C3 | Foreign Recharts children under Body → twin parts | report Recharts imports | not surveyed |

## pie-chart-api (PieChart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts pie SVG → `pieLayout` and `ChartArc`; totals and emphasis semantics kept | report renderer DOM | not surveyed |
| C2 | Div action legend and hover-only detail → native toggles and slice keys (`listbox`); selection triad, fallback, agent `selectSeries` | report ref/event types and tab order | not surveyed |
| C3 | No slice activation callback → additive `onPointActivate` on the root (Enter/click on a slice) | none; additive | new API |

## horizontal-bar-stack-api (HorizontalBarStack)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | CSS flex segments → SVG `ChartRects` from `shareLayout`; HTML labels kept | report segment selectors and ref assumptions | not surveyed |
| C2 | DS Tooltip and actionable div → one chart tooltip, a `listbox` plot whose Enter/click calls `onSelect` (arity kept); selection triad, fallback, agent | report tab order and ref types | not surveyed |

## bar-list-api (BarList)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | CSS bar per row → SVG rect from `shareLayout`; HTML label/value kept | report bar selectors | not surveyed |
| C2 | Actionable div row → native button with roving arrows and full forwarding; passive rows unchanged; opt-in fallback, `textValue` on `BarListItem` | report refs, events, tab order | not surveyed |

## funnel-api (Funnel)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts ribbon container → SVG from `funnelLayout` with the same cubic paths and title cells | report `recharts-*` selectors | not surveyed |
| C2 | Native step buttons kept, plus roving arrows and model readout; opt-in fallback, `textValue` on `FunnelStep` (needed when `name` is not a string) | report tab order only | not surveyed |

## metric-api (Metric)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Custom sparkline SVG → `ChartLine`/`ChartArea` at a fixed logical size (same viewBox and paths) inside a named focus owner; static Metric unchanged | report plot wrapper/ref assumptions | not surveyed |
| C2 | Pointer-only detail → keyboard point detail; ReactNode formatters need text for the readout (`agentLabel`/text formatter); opt-in fallback | report tab order; JSX-only formatters | new API |

## Analytics, test ids and stories

`Lab/components/Chart/ANALYTICS_GAPS.md` inventories frame, plot, legend item, list row/step,
tooltip, zoom endpoint, confirm and fallback seams, linked from each API.md. Consumer
`data-*`/`aria-*`/handlers/`ref` on an interactive exported part reach the focusable node (the
plot, a legend button, a list row button). SVG marks take attributes only; a segment or slice is
not a separate interactive node, so its analytics gap is documented with the `onPointActivate`/
`onSelect` workaround. The one exception, `LineChartLine`'s forwarded pointer handlers, is listed
there as pointer-only with its keyboard equivalent. No analytics props, no blanket `stopPropagation`. Stories are paste-ready
usage: inline compositions, no local JSX helpers, overlays and fallbacks closed by default.

## Coordination

Table integrates first; Charts rebases before its final gates. Merge shared maps by entries and
rerun generators; never take a whole file from one side.

| Shared surface | Charts owns | Reconciliation |
| --- | --- | --- |
| `Lab/tests/coverage.test.ts`, `coverageExemptions.ts`, `agentViewExemptions.ts` | look alternative, chart browser titles, removal of the Charts title exclusion at P8 | keep Table's entries and discovery changes |
| `Lab/MIGRATION.md` | the ten sections above | keep `table-api` |
| `B/size-budget.json`, `B/scripts/size.ts` | chart rows and `CLOSURE` probes | rebuild merged B and re-measure both |
| `B/src/index.ts`, `react/index.ts`, docs model | chart exports and gap APIs | Charts only |
| `Scripts/lab-a11y/*`, `Scripts/lab-chart-geometry.ts`, `chart-size-budgets.json` | chart runner, registries, budgets | keep Table imports and keys |
| `packages/design-system/package.json`, `pnpm-lock.yaml` | `pixelmatch`, `pngjs` devDependencies | Table adds none |
| `Kit/DataChart`, `Kit/IncidentLanes`, `B/skills/wallarm-ui/references/charts.md` | updates for new layouts and parts | Charts only |
| `B/docs/**`, `B/dist/metadata/**` | regenerated, never hand-edited | merged build is authoritative |
| `sizeHandle.ts`, `agent.ts`, `Lab/lib/formatDateTime.ts`, Table/DataTable/gridFocus | none | not edited by either session except their owner |

## Risks

| Risk | Mitigation |
| --- | --- |
| Layout defaults (gutters, `charWidth: 6`, 64px bar cap, band x) differ from Recharts geometry | DS capture first; twins pass options until geometry and screenshots match; defaults change only with Kit pinned tests |
| Composite `grid`/`listbox` with one active descendant behaves unevenly on real screen readers | id per address (built); manual NVDA/VoiceOver pass before P8; any fix lands in the primitive once |
| Gap APIs (G4 zoom, G6 selection) grow the primitive and ChartRoot's bundle | size rows per probe; zoom is a separate slot set; measured, not padded |
| List charts (BarList, Funnel) diverge from plot charts in keys | documented decision; both use the same model, agent read and fallback |
| Non-compiled consumers rebuild model and geometry each render | documented `useMemo`; O(rows × columns) build measured (< 4 ms at 10 000 points) |
| CSS `transform: translate(var(--chart-x))` on SVG | browser-tested cursor and marker; evergreen support |
| Context geometry and store geometry one commit apart | only pointer and anchor read the store; same object lands before paint |
| Canvas-free label estimate drifts with fonts | `charWidth` knob and a test pinning the 0.6em assumption to `chartTickClasses` |
| Recharts removal changes consumer selectors and refs | per-family MIGRATION rows and the oracle adaptation ledger |

## Open questions

Only these remain open; everything else above is decided.

1. **DataChart's role.** Does the `DataChart` kit become the internal kit the DS chart twins are
   built on (with `LineChart`, `ColumnChart` and the rest as thin presets over it, making
   `DataChart*` names public API), or does it stay a lab reference while each twin composes the
   behaviors parts directly? This spec's phases work either way; the answer changes where shared
   tooltip, legend and mark registration code lives (`Kit/DataChart` vs `Lab/components/Chart`).
2. **Generated strings.** The data utilities' default labels (`'Events'` in `bucketByTime`,
   `'Other'` in `topN`/`top`, `'Value'` as `valueLabel`) are plain English options today, as are
   the primitive's "No data", "Loading", summary and key help (the chart primitive has no
   `messages` option yet). Should these defaults go through a messages mechanism, or stay
   overridable options as built?
