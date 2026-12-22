# Charts twins: behaviors interaction, React SVG and d3 math

Date: 2026-12-22; revised after independent review and the user's renderer decision.
Implementation baseline is the coordinator's rebased `ispashkov/feat-behaviors`, including
main's #597, #607 and #609. Runtime contracts were checked at
`fba61751fd403d4f9e50423090e22104c2f36ec9`; post-#609 stories and metadata gates were checked at
`origin/main = 23734f1ec03d214dea47acbe6f3d216bd293e2d1`. Branch from the final integrated
behaviors tip supplied by the coordinator, verify that main revision is an ancestor, and record
the actual SHA before C1. The spec-writing branch stays unmoved for the coordinator to transplant.
Do not implement on the old `17fa108e0` baseline or rebase onto main alone.

This supersedes the Charts portion of
`docs/superpowers/plans/2026-12-09-behaviors-table-charts-roadmap.md`, including its Recharts
renderer, public-scale-hook and pixel-valued zoom proposals. The parallel contract is
`2026-12-22-behaviors-table-twin-design.md` in this directory. Paths are repository-relative:
`DS` = `packages/design-system/src/components`, `Lab` = `packages/design-system/src/lab`,
`B` = `packages/behaviors`, `Scripts` = `packages/design-system/scripts`.

## Goal, boundaries and definition of done

Build twins for `Chart`, `AreaChart`, `BarChart`, `BarList`, `ColumnChart`, `Funnel`,
`HorizontalBarStack`, `LineChart`, `Metric` and `PieChart`. There is no SimpleCharts folder.
Preserve their public compound API, data semantics, formatting, callbacks and appearance.
React owns every rendered SVG/HTML node. d3 supplies pure math in the lab only; Recharts is
absent from all twin implementation imports, including types. Existing production DS stays
unchanged and continues to depend on Recharts until a separately authorized production swap.

The behaviors `chart` primitive owns keyboard focus, interaction arbitration, announcements
and agent access to an abstract data model. It has no d3 dependency and cannot render a chart.
The lab owns scales, paths, layout, responsive observation, SVG parts and styled floating detail.
This split obeys the layer rule and lets any renderer supply point coordinates without putting
rendering dependencies in the interaction engine.

Table and Charts execute in parallel in separate sessions/worktrees. Table owns Table,
EditableCell discovery, DataTable, reorder guards and grid spans. Charts owns the ten folders
above, chart primitive/parts and the visual runner. The fallback uses a plain semantic table,
not the unfinished Table twin. `showDataTable?: boolean` remains opt-in and false by default;
when true, its disclosure starts closed. Neither session changes `sizeHandle.ts`.

Non-goals: a general charting library, new chart families, a new theme, generic d3 DOM wrappers,
server data fetching, default visible data tables, production swap or publishing. No
`d3-selection`, `d3-transition`, `d3-axis`, d3 DOM mutation, hand memoization or Figma URLs.
No runtime dependency is added to behaviors; `@floating-ui/dom` remains its only one.

Done means all ten completed folders pass the lab coverage matrix, the Charts title exclusion
is removed, all nine DS unit oracle files below pass with only the explicitly logged test
harness/selector adaptations, and every DS e2e scenario is covered. Local served-Storybook
axe, ARIA, keys, screenshots and geometry checks are green. API.md, living chart docs,
behaviors docs and migration rows ship with the implementation. Agent reads are bounded and
work without hover or DOM scraping; mutation actions verify their outcomes. Bundle/closure
checks demonstrate the renderer removal and the budgets below, not just an exit-zero report.

## Required reading and verified inventory

Read root `CLAUDE.md`, `B/CLAUDE.md`, lab `README.md`, `API_CONVENTIONS.md`, `DOCS.md`,
`MIGRATION.md`, `.claude/rules/{coding-standards,component-development,charts,metrics,test-id,e2e}.md`,
`docs/test-id-pattern.md`, `docs/metrics/contract.md`; every chart's barrel, root, context,
stories, tests, constants and living docs. Follow one component/hook per file, including private
parts. Reuse safe DS leaf files only after the transitive dependency check described below.

| DS feature / source | Lab implementation / d3 math | Status and decision |
| --- | --- | --- |
| `Chart/{Chart,ChartHeader,ChartTitle,ChartActions,ChartEmpty}.tsx`, classes | Same frame classes and lab Button/Tooltip composition | Existing styling; no chart state/tab stop on the frame alone. |
| `Chart/internal/ChartDelta.tsx` | Local shared ChartDelta, MetricDelta wrapper | Exists as a private shared component; not absent and not a public Chart export. |
| `Chart/internal/{ChartHoverCard,ChartTooltipFloat}.tsx` | Split hover-card parts; replace Float with one lab tooltip portal/autoPosition adapter | Existing card is role-free; shared wrapper supplies semantics for both pointer and keyboard. |
| `Chart/lib/{chartPalette,clamp01,hoverSync}.ts` | Reuse safe palette/clamp; replace DOM/data-slot hoverSync with chart-instance state and scoped sync bus | Existing helpers; new interaction bridge. Never scrape SVG for model data. |
| `Chart/lib/timeFormatters.tsx`, `hooks/useChartTimeFormatters.ts` | Re-export `Lab/lib/formatDateTime.ts` formatChart*; new hook and withTimezoneChip adapter | Existing date-fns-free functions; import DS `DateFormatProvider/useDateFormat` directly (safe). No lab DateFormatProvider exists. |
| Line/Area/Column bodies and axes | React `<svg>`, `<g>`, `<text>`, `<line>`; d3 scalePoint/scaleBand/scaleLinear, ticks/extent | New renderer; preserve margins, gutters, axis props, formatting, tick filtering and clipping. |
| `LineChartLine`, `LineChartRange`, rangeGeometry | d3 line/area/curves, React clipPaths and range rects | New drawing; preserve split in-range/out-of-range strokes, shadow, dashed and null-gap behavior. |
| `AreaChartArea`, variants | d3 area and stack with diverging offsets for signed stacks | Standard/stacked only; no new percent mode. Preserve baseline, stack order and opacity. |
| `ColumnChartStack`, resolveColumnWidth | d3 band/category geometry, stack; React rects | Preserve reversed series order, width resolution, corner/ruler and zero/negative behavior. |
| `BarChart*` | Same math with category on y and value on x; local axis/grid/tooltip parts | Added since roadmap; horizontal cartesian stack, not BarList. |
| `PieChartDonut`, center, legend, skeleton | d3 pie/arc; React paths, gradients, text/HTML center | Preserve sanitation, arc order, radii, padding/corners and selected emphasis; selection never filters totals. |
| `HorizontalBarStack` | Numeric cumulative fractions and React SVG rects; lab Tooltip | Current plot uses CSS; preserve labels, widths, sanitation, selectedNames and onSelect. SVG replacement is recorded. |
| `BarList*` | Value-to-width scale and React SVG rect per row; HTML labels/native buttons | Current bars use CSS. Preserve consumer item composition and passive vs actionable rows. |
| `Funnel*`, `lib/funnelGeometry.ts` | Retain exact pure ribbon geometry, React SVG groups/paths; no generic d3 funnel exists | Existing custom geometry is the oracle. Remove Recharts positioning, preserve cubic paths, padding and title cells. |
| `MetricSparkline` | Existing index/value math plus d3 curves only where path parity holds | Already custom SVG; preserve viewBox, path order and curves exactly. Port pure formula where d3 rounding would change its oracle. |
| Legends, BarList items, Funnel steps | Native buttons/roving focus; chart primitive selection/visibility | Existing legends become buttons only when actionable; display-only text stays passive. Funnel is already native-button based. |
| `LineChartZoomBrush/Popover`, Area shared zoom | bindDrag and chart index-valued pending range; lab Popover | Existing two-phase pointer contract stays. New endpoint separators do not use sizeHandle. |
| B `gridFocus.ts`, `sizeHandle.ts`, `resize.ts`, `overflowFit.ts` | New chart navigation; lab ResizeObserver sizing | gridFocus moves DOM cells; sizeHandle/createResize are user-drag tools, not passive responsive observation. overflowFit demonstrates contentRect observation, not a public generic size hook. |
| `behaviors/platform/announce.ts`, `autoPosition`, `definePrimitive.agent` | Reuse foundation; new chart model/agent adapter | Existing infrastructure; no new behavior group or agent-core changes. |

Current iteration parts such as `B/src/react/parts/calendar/Calendar.tsx` / CalendarWeeks
support render-function children. Use that pattern in primitive stories. Overlay `holdExit`
already exists; use lab presence instead of a second exit timer. `checkComponent` checks real
part forwarding, naming, analytics, test IDs and fixtures; it does not invent an APG chart pattern.

## Dependencies and package boundary

In `packages/design-system/package.json`, add these exact **devDependencies** in C1b, and
update only that importer plus the necessary existing references in `pnpm-lock.yaml` using
pnpm 10.33.2. They are already resolved transitively through Recharts/victory-vendor:

| Direct math import | Version | Direct type package/version |
| --- | --- | --- |
| `d3-scale` | 4.0.2 | `@types/d3-scale` 4.0.9 |
| `d3-shape` | 3.2.0 | `@types/d3-shape` 3.1.8 |
| `d3-array` | 3.2.4 | `@types/d3-array` 3.2.2 |
| `d3-interpolate` | 3.0.1 | `@types/d3-interpolate` 3.0.4 |

Use named imports, never the d3 umbrella or victory-vendor. d3-scale already brings d3-time
3.1.0, d3-time-format 4.1.0 and d3-format 3.1.2; d3-shape brings d3-path 3.1.0. They are allowed
math dependencies, but this plan needs no direct imports from them: public chart text keeps
existing formatChart* behavior, shape generators supply paths, and scaleTime is in d3-scale.
Their transitive type dependencies are provided by the four direct @types packages. If a future
feature directly imports another module, declare it directly then; do not rely on pnpm hoisting.

Also add devDependencies `pixelmatch: 5.3.0` and `pngjs: 6.0.0` for the `.mjs` screenshot helper
below (both versions exist in the lockfile; JS helper needs no new @types package). Do not
change behaviors/package.json. `check:no-lab` must keep the lab and direct math imports out of the published
DS build. Its current guard checks lab/behaviors reach, not all devDependencies: extend
`Scripts/noLabProblems.ts` and `Scripts/check-no-lab.test.ts` to reject direct d3 math imports in dist
while those modules are devDependencies (permit them after promotion). Recharts may still
use its own math transitively. Run DS build before this guard. At the later DS swap, move the four math modules to DS `dependencies`, retain their
@types and visual tools in devDependencies, and remove Recharts only when no production import
remains. That swap/dependency promotion is outside C1–C5.

Add `Lab/components/Chart/Chart.dependencies.test.ts`: walk every non-test, non-story source
under all ten twin folders through `src/testUtils/arkReach.ts`. Pass a combined pattern for
Recharts/victory-vendor, Ark/Zag, banned d3 modules and DATE_LIBS as `forbiddenAll` (third
argument), so type-only edges count. Keep B's layer test green and add an explicit dependency assertion covering
all chart primitive/parts sources for d3 and DS imports. Test-only oracle readers may inspect DS Recharts DOM; generated DS story
halves may retain DS imports. No chart implementation may import Recharts types or private state.

## Public twin API and contexts

At each folder's completion, its `index.ts` exports every current DS name and accompanying
Props/data/render types. No umbrella SimpleCharts barrel. Preserve generics, required props,
defaults, slot composition and old callback arity; old callbacks do not gain a details argument.
Use local structural types when DS types transitively import Recharts. Exact compatibility is
checked by compiled consumer fixtures in `Chart/Chart.api.test.tsx`. The deliberate exception
is foreign Recharts children passed directly into a Body: they depended on Recharts context and
are no longer supported. DS-exported parts and consumer wrappers composing those parts remain
supported; arbitrary Recharts Line/Axis/Tooltip children must migrate to the twin equivalents.
Record this in each affected migration/API section; no hidden Recharts compatibility runtime.

| Folder | Public exports to preserve |
| --- | --- |
| Chart | Chart, ChartHeader, ChartTitle, ChartActions, ChartEmpty, ChartColor, ChartTimeFormatters, useChartTimeFormatters, formatChart* and withTimezoneChip |
| LineChart | LineChart, Body, Empty, Grid, Line, XAxis, YAxis, Legend, LegendItem, Tooltip; HoverPopover, HoverPopoverRow, HoverPopoverDot, HoverPopoverTimestamp; Range; ZoomBrush, ZoomPopover, ZoomPopoverConfirm, ZoomPopoverRange (each prefixed LineChart); LineChartDatum/Series/ZoomRange/LegendOrientation and all barrel types |
| AreaChart | AreaChart, AreaChartArea, AreaChartBody, AreaChartVariant; compose lab LineChart parts |
| ColumnChart | ColumnChart, ColumnChartBody, ColumnChartStack, ColumnChartXAxis; compose lab shared axes/legend/tooltip |
| BarChart | BarChart, Body, Empty, Grid, Stack, Tooltip, XAxis, YAxis (each prefixed BarChart), tooltip render args |
| PieChart | PieChart, PieChartDatum, Donut, Legend, LegendItem, LegendPercent, LegendValue, LegendDot, Center, CenterLabel, CenterValue, Skeleton (each prefixed PieChart), percentage variant/plural rules/types |
| HorizontalBarStack | HorizontalBarStack, HorizontalBarStackDatum, HorizontalBarStackSkeleton |
| BarList | BarList, BarListItem, BarListBar, BarListLabel, BarListPercent, BarListValue, BarListSkeleton |
| Funnel | Funnel, FunnelStep, FunnelSkeleton, FunnelColor, FunnelStart |
| Metric | Metric, MetricCaption, MetricDelta, MetricHeader, MetricSkeleton, MetricTotal, MetricValue, MetricSparkline; connector and sparkline Point/Curve/Color types |

Each component gets `<Name>.tsx`; each folder gets `index.ts`, `API.md`, `<Folder>.stories.tsx`,
`<Folder>.test.tsx`, `<Folder>.scenarios.test.tsx`, `<Folder>.analytics.test.tsx` and
`<Folder>.testid.test.tsx`. Add `.ds.test` files only where the oracle manifest lists them.
No per-twin MDX: API.md and stories follow the lab convention. Add `docs/<Folder>.md` to these
chart twins deliberately under the chart-specific living-doc rule; record states, edge cases,
interactions and accessibility, including Area's new behavior. B's primitive Chart.mdx is separate.

Mirror the private `LineChartContext.ts`, `AreaChartContext.ts`, `BarChartContext.ts`,
`PieChartContext.ts`, `BarListContext.ts`, `FunnelContext.ts` names. Each root owns one normalized
model and one chart primitive; split data/geometry and active-point subscriptions. Legends and
tooltips share that instance, not synchronized copies. Shared context/types live in
`Chart/chartContext.ts` and `Chart/types.ts`. A frame alone and textual Metric have no chart state.
JSX-composed BarListItem/FunnelStep register data through `Chart/lib/chartModelRegistry.ts` and
`Chart/hooks/useChartModelItem.ts`; stable registration keys/order, update cleanup and StrictMode
are tested. Data comes from props, never label DOM or generated SVG.

Additive public fields/parts:

- `showDataTable?: boolean` on every data root including MetricSparkline (not static Metric or
  Chart); false by default. Plain semantic disclosure/table, closed initially.
- `agentLabel?: string` on BarListItem/FunnelStep and MetricSparkline. A string BarListLabel
  registers its text; agentLabel wins. Require explicit text for JSX labels; never stringify JSX.
- Keep Line/Area `filteredKeys`; add it to Column/Bar. Add `defaultFilteredKeys?: string[]` and
  `onFilteredKeysChange?: (keys: string[], details: ChartSelectionChangeDetails) => void` to all
  four. Keep Pie/HorizontalBarStack `selectedNames`; add matching defaultSelectedNames and
  onSelectedNamesChange. Selection is emphasis, not filtering or recomputing totals.
- `ChartSelectionChangeDetails = ChangeDetails<'legend-press' | 'imperative'>` and corresponding
  reason type are exported by lab Chart. New callbacks support source/cancel; old onSelect and
  onActiveKeyChange callbacks retain exact arguments and fire once. Preserve existing aria-current and selected
styles alongside new toggle aria-pressed.
- `ChartPlot` exported by lab Chart forwards className/ref/data/aria/handlers to the actual
  focus owner. Existing exported Body is that owner when present; don't add two wrappers/tab stops.
- `LineChartZoomStart` and `LineChartZoomEnd` plus Props types are additive endpoint composition
  seams, present only during a pending selection, with native separator attributes.

Line/Area keep activeKey, onActiveKeyChange, syncId, syncMethod and zoom. Column/Bar do not
currently expose sync or zoom: don't add them. Keep controlled refusal authoritative. Legacy
onClick/onSelect alone owns state; don't additionally toggle it. Consumer handler runs first;
preventDefault cancels built-in activation. Actionable legacy div legend/BarList rows become
native buttons with button refs/event types; passive rows remain passive. Record that migration.

Replace the Recharts-derived SyncMethod with a local structural compatibility type in
`Chart/lib/chartSyncTypes.ts`: `'index' | 'value' | ((ticks: readonly ChartSyncTick[],
data: ChartSyncEvent) => number)`. Tick has value: unknown, coordinate/index: number and
optional offset. Event retains activeTooltipIndex and activeIndex (`number|string|null|undefined`),
isTooltipActive, activeLabel (`string|number|undefined`), activeCoordinate (`{x:number;y:number}`
or undefined) and activeDataKey (string/number/function or undefined). Use unknown for datum
input, never any. Add type fixtures for existing callback declarations and runtime fixtures for
each event field. Compatible narrow generic consumer callbacks must retain their inference.

## Behaviors chart primitive and agent surface

Create `B/src/primitives/chart/{chartPrimitive,chartTypes,chartNavigation,chartAgent}.ts`,
with matching `.test.ts` files. Export chart and public types from `B/src/index.ts`. Layer 2
imports only kernel/lower layers: no React, DS, d3, Recharts or browser globals at module load.
Public APIs have TSDoc, helpers are @internal; no behavior-group entry is needed for a primitive.

```ts
type ChartKind = 'line' | 'area' | 'column' | 'bar' | 'pie' | 'bar-list' |
  'horizontal-bar-stack' | 'funnel' | 'sparkline';
interface ChartPoint {
  key: string; x: string | number; y: number | null;
  xText: string; yText: string;
  coordinate?: { x: number; y: number }; // caller's local SVG space; absent before layout
}
interface ChartSeries {
  key: string; label: string; points: readonly ChartPoint[];
  visible: boolean; selected: boolean;
}
interface ChartFocus { series: number; point: number }
interface ChartRange { fromIndex: number; toIndex: number } // inclusive
interface ChartOptions {
  kind: ChartKind; label: string; series: readonly ChartSeries[];
  orientation?: 'horizontal' | 'vertical';
  focus?: ChartFocus | null; defaultFocus?: ChartFocus | null;
  onFocusChange?: (focus: ChartFocus | null, details: ChartFocusChangeDetails) => void;
  range?: ChartRange | null; defaultRange?: ChartRange | null;
  onRangeChange?: (range: ChartRange | null, details: ChartRangeChangeDetails) => void;
  requestVisibility?: (key: string, visible: boolean) => boolean | Promise<boolean>;
  requestSelection?: (key: string, selected: boolean) => boolean | Promise<boolean>;
  requestRange?: (fromIndex: number, toIndex: number) => boolean | Promise<boolean>;
  requestRangeClear?: () => boolean | Promise<boolean>;
}
```

ChartFocusChangeDetails uses reasons `'keyboard'|'pointer'|'reconcile'|'imperative'`;
ChartRangeChangeDetails uses `'keyboard'|'pointer'|'cancel'|'imperative'`, both kernel ChangeDetails.
request* are internal model adapters, not consumer callback types. They resolve after the owner
has rendered acceptance/refusal; bound acceptance to 1 second and cancel on unmount. Reconcile
invalid focus after filtering/data changes by identity, then nearest valid point; no callback
on initial mount or repeated controlled echo. Null/nonfinite values are missing, not zero.
Schema lists every option so model props cannot leak to DOM. Use #dev validation warnings.

Primitive API: focusPoint(focus|null, details?), move(key,event), hoverPoint(focus|null,event?),
showSeries(label,on), selectSeries(label,on), zoomTo(fromLabel,toLabel), resetZoom(),
readPoints(options), readSeries(options), summary(), items(). Internal zoom endpoint method
moveEndpoint('start'|'end', key, shift) mutates only the pending inclusive index range.
Slots: root, plot, legend, legendItem, zoomStart, zoomEnd, dataTableTrigger, dataTableContent.
root registers a named group, plot is one focusable group with aria-roledescription="chart".
No application/grid role, hidden focusable nodes or fake aria-activedescendant targets.

React layer 3: `B/src/react/parts/chart/ChartRoot.tsx`, `ChartPlot.tsx`, `ChartLegend.tsx`,
`ChartLegendItem.tsx`, `ChartSeries.tsx`, `ChartPoints.tsx`, `ChartZoomStart.tsx`,
`ChartZoomEnd.tsx`, `ChartDataTableTrigger.tsx`, `ChartDataTableContent.tsx`, plus chartContext.ts,
chartParts.ts, index.ts and Chart.test.tsx. Exactly one createParts(chart, ...) call lives in
chartParts.ts; retain the project's pure-factory annotations (`/*! @__NO_SIDE_EFFECTS__ */`
on factories and pure call annotation where needed) so leaf imports don't pin adjacent parts.
Per-component files export one part. ChartSeries/ChartPoints use render-function iteration
like CalendarWeeks. Closure tests prove ChartPlot/ChartLegendItem import no unrelated primitives.

C1a must also update `B/src/tests/fixtures.ts` with a chart fixture and horizontal key sequences
for direction checks, and `B/src/tests/coverageExemptions.ts` with only
`chart: [{check:'pattern', why:'a chart: no APG chart pattern'}]`. Supply direct navigation,
button/toggle/disclosure/separator key tests instead. The agent key is on definePrimitive.
`B/stories/Chart.stories.tsx`, `Chart.mdx` (`Behaviors/Primitives/Chart`) and `B/guides/charts.md`
are required. Add real agent-view coverage, no blanket B/stories/agentViewExemptions.ts entry.
Inspect docs auto-discovery in `B/src/tests/docs/model.ts`; adjust only if needed. Generated
B/docs/chart.md, primitives index and dist/metadata are rebuilt, ignored and never hand-edited.

Agent `read` returns this bounded summary (not 10k point objects):

```ts
{
  label: 'Attack volume', kind: 'line', seriesCount: 2, pointCount: 10000,
  visibleSeries: ['Attacks', 'Blocked'], selectedSeries: [],
  focused: { series: 'Attacks', x: '12 Mar 14:00', y: '1204' },
  range: null, missingCount: 3,
  capabilities: { visibility: true, selection: false, zoom: true }
}
```

Cap visible/selected labels at 50 with remaining counts. items are read-only label/value pairs,
one per loaded point, stable internal value; label includes series, formatted x/y, disambiguating
ordinal when necessary. The bridge query returns at most 50 with `from`, not a custom rich row
page. A C1a createAgent test must prove an item cannot be selected by act(): no generic point
select action is registered. Snapshot for 10k points must report count, not serialize all data.
If the generic bridge ever changes to treat these items as choosable, use series/x labels only
in items and keep numeric rows in readPoints; don't change agent.ts or add point mutation.

| Agent action | Label-based arguments and result |
| --- | --- |
| readPoints | `{series?: string, from?: number, limit?: number}`; default 20, max 50; returns rows with series label, x/y raw and formatted values, missing/visible/selected plus total/nextFrom |
| readSeries | `{from?: number, limit?: number}`; max 50; label, point count, visible/selected, min/max and missing count |
| showSeries | `seriesLabel: string, on: boolean`; only filtering-enabled cartesian roots |
| selectSeries | `seriesLabel: string, on: boolean`; only emphasis-enabled Pie/stack roots |
| zoomTo | `fromXLabel: string, toXLabel: string`; only zoom-enabled Line/Area; inclusive sorted range |
| resetZoom | no arguments; calls the existing zoom reset contract |

AgentSurface.actions is static. Publish capabilities; unavailable or refused operations throw
before a false success is reported. Names resolve exactly, missing/ambiguous labels and invalid
booleans/ranges refuse atomically. These action verbs deliberately avoid /^set[A-Z]/: agent.ts
otherwise interprets args[0] as a goal value for a store key/getter, which is wrong for label-first
mutations. Adapters verify the latest semantic state after the owner update; already-satisfied
requests return true with no callback. Test success, idempotence, refusal and bridge result for
each action through createAgent().act, not only direct method tests. For async postcondition
waits, internal store pending:boolean/error:unknown are required: clear error/set pending before
work; clear pending on success/refusal/cancellation and expose the error on refusal. Reuse
B/src/behaviors/core/action.ts runAction. agent.ts settle waits on store.pending, not arbitrary
returned Promises; test delayed acceptance/refusal so act cannot report success early. Keep old
callback arity. Read-only actions remain synchronous and return their bounded payload directly.

```ts
const agent = createAgent(); // @wallarm-org/behaviors/agent
await agent.snapshot();
await agent.query({ within: 'Attack volume', text: '12 Mar', from: 0 });
await agent.act({ steps: [
  { ref: 'Attack volume', action: 'readPoints', args: [{ series: 'Attacks', limit: 20 }] },
  { ref: 'Attack volume', action: 'showSeries', args: ['Blocked', false] },
  { ref: 'Attack volume', action: 'zoomTo', args: ['12 Mar 14:00', '12 Mar 16:00'] },
] });
```

Use native button bridge actions for actionable legend/step controls, honoring confirmation
marks. Test wds:agent-action, read-only charts, numeric-looking labels, 100-series bounds,
unmounted data, stale refs and disconnect cleanup. Coordinates are never agent action arguments.

## Geometry, responsive rendering and motion

Create pure shared helpers under `Lab/components/Chart/lib`: chartLayout.ts, chartScales.ts,
chartTicks.ts, chartDomain.ts, chartStack.ts, chartPointCoordinates.ts, chartHitTest.ts and their
unit tests. Share only when a second chart uses a helper; chart-local curves/ranges stay in that
family. Return immutable serializable geometry; scales/generators may be local pure calculation
objects, not mutable global caches. React renders SVG from the result; no d3 DOM lifecycle.

`Chart/hooks/useChartSize.ts` observes the Body content box with ResizeObserver, reads entry
contentRect, batches state updates at most once per animation frame, ignores unchanged sizes,
and cleans up observer/frame on unmount. Preserve initial height/aspect and zero-size behavior.
Existing resize/createResize utilities are drag mechanisms and are not reused for observation.
No DOM reads during render or path generation; no getBoundingClientRect per point/mousemove.
Tests assert one observed size transaction per frame, resize loop avoidance and hidden-to-shown
recovery. Use a measured layout version so scales, SVG and point coordinates commit together.

Axes/series register semantic descriptors through local context before a completed drawing:
`Chart/hooks/useChartPart.ts` and `Chart/lib/chartPartRegistry.ts` own stable id/order plus
cleanup, and `Chart/internal/ChartSvg.tsx` renders the composed geometry. Preserve JSX slots
instead of flattening only direct children (fragments/conditional parts must work). Registration
happens after commit, compares descriptor values, and triggers one geometry revision, never a
render-time store write or a loop. SSR renders the sized shell; first client geometry is withheld
until required dimensions/axis descriptors are ready, with no tooltip at (0,0). Test StrictMode,
conditional axes, consumer rerenders and no duplicate registration. Static defaults provide the
same DS plot when optional axes are absent.

Geometry rules, all pinned by DS-captured fixtures before replacement:

- Domain/type: category is default; use stable index geometry for duplicate categories and
  scalePoint for line/area, band for bars. Numeric/time x uses continuous scales only when the
  DS props request it. Preserve finite signed values; null gaps and empty/all-equal domains
  follow DS behavior. Parse numeric, auto, dataMin/dataMax and their arithmetic domain strings
  with a restricted parser, never eval. Explicit ticks win; keep domain clipping/overflow rules.
- Axis layout: default Line margins top 0/right 12/bottom 0/left 0, y gutter 38 and x height 16.
  Preserve all XAxis/YAxis props, including tickCount, ticks, domain, padding, density (64/32/16
  gap), interval variants, hideTicks, axisLine and width. Preserve inward edge label anchors,
  Y top-label suppression, bottom-grid-line suppression and keepBottomLine. d3 ticks/nice are
  candidates, not an excuse for changed values: reproduce DS tick fixtures when d3 differs.
- Text collision: measure tick labels with one cached canvas context after fonts are ready,
  keyed by font/text; no SVG layout reads per label. Apply the DS interval/min-gap policy and
  preserve tickFormatter(value,index) ordering. Font readiness invalidates once. Test custom
  formatter, RTL, narrow widths, sparse/dense, explicit ticks and hidden axes.
- Line/area: map supported curve values to d3 curveLinear/curveMonotoneX/curveStep or the
  matching explicit d3 curve; preserve DS connect-null rule, closed area baseline and clips.
  Keep line stroke 2, dash 6 4, grid 4 4, cursor 4 2, inactive opacity .3, shadow .2 to .06.
  Range uses existing rangeGeometry, rect clips and overlay copy, with collision-free useId ids.
- Stacks: cumulative endpoints per visible series, separate positive/negative stacks where DS
  supports them; Column reverses series so the first series is on top. Focus anchors use segment
  center, not scale(rawY). Area stacked focus uses its rendered cumulative endpoint. Raw tooltip
  values remain raw. Respect resolveColumnWidth and Bar category paddings/corner recipes.
- Pie: size 120, outer radius 60, inner radius 48, corner radius 2, padding angle 2 degrees as
  current defaults; convert d3 radians and its starting-axis convention explicitly. Match DS
  zero/negative sanitation, totals and legend order. Focus anchor is arc mid-angle/mid-radius.
- Funnel: retain funnelGeometry's cubic paths and segment widths, including two-column and
  skeleton path fixtures; SVG becomes local, step buttons/HTML labels remain. Do not replace
  this geometry with generic trapezoids. BarList/stack use corresponding scaled rect geometry
  while retaining HTML labels and DS spacing/rounding.
- Sparkline: preserve viewBox `0 0 (n-1) 48`, area then line path order, curve and pointer snap
  behavior. Empty/single/equal values have explicit fixtures. Do not move Metric's index.ts
  before this complete implementation and its existing oracle/scenarios.

Point coordinates are produced by these same pure scales and geometry as the drawing. No
Recharts hooks and no path measurement race. `Chart/hooks/useChartPointAnchor.ts` maps local
SVG points to viewport using the observed viewBox/viewport transform plus the cached container
origin. `Chart/internal/ChartPointAnchor.tsx` renders the HTML virtual anchor/overlay bridge
outside the aria-hidden SVG; it never renders HTML inside SVG. Origin is refreshed on resize,
scroll and transform changes through autoPosition's lifecycle; batch one rect/transform read
per frame, not per point. Use getScreenCTM once per required update for transformed ancestors,
or its tested affine equivalent; don't add plot margins twice. VirtualReference has a zero-size
rect at that point and contextElement = plot. Missing/invalid geometry suppresses the popup.

Motion uses existing tokens/classes. Cartesian plots retain the 400ms ease-out fade on owned
SVG groups instead of recharts-* CSS selectors; do not add per-point path morphing. Pie keeps
its 400ms ease-out sweep with a single cancellable React animation progress driver using
interpolateNumber, not d3-transition. Funnel retains 120ms per-step delay, 350ms label fade
with 250ms delay and 150ms opacity transition. `Chart/hooks/useChartMotion.ts` owns that one
rAF driver where necessary. prefers-reduced-motion disables animation and cancels in-flight
frames immediately; unmount cancels too. Static charts schedule no ongoing frames. Palette,
surfaces, borders and text use DS tokens/currentColor in light/dark; no new hardcoded hex colors.

## Pointer, keyboard, tooltip, sync and zoom

One active-source controller arbitrates real pointer movement and keyboard navigation. Render
exactly one shared lab tooltip for pointer and focus, using ChartHoverCard content and
ChartTooltipFloat's replacement, with autoPosition anchored at the model point. Do not retain
a Recharts Tooltip for hover. Pointer hit testing uses shared category/point geometry and
bisector for sorted continuous x; no per-point listeners, SVG scraping or nearest-value guesses
for unsorted categories. A real move takes precedence; a synthetic enter after a redraw does
not steal keyboard detail. Plot leave restores a still-focused keyboard point; leaving the
chart closes it. Legend hover highlights without inventing an x position. Funnel's existing
focused-step precedence remains. Handle pointer cancellation, touch and cleanup explicitly.

`Chart/lib/chartSync.ts` is a lab-only registry keyed by syncId, with subscription cleanup and
source/version guards against echo. Sync index/value/custom callback uses the structural types
above; receivers compute their own coordinates from their own scales. Remote pointer sync never
steals actual DOM focus or creates duplicate announcements. Preserve custom callback arguments,
activeKey behavior, range synchronization actually exercised by DS and differing-length datasets.
Lab twins synchronize with each other, not arbitrary external Recharts instances: no private
Recharts event bus import. Record that interoperability boundary in the Line/Area migration rows.

Keyboard model:

- Cartesian plot: one Tab stop; Left/Right moves x, Up/Down visible series at the same x,
  Home/End first/last x, PageUp/Down moves max(1,ceil(n/10)) x positions. Clamp, never wrap.
  RTL reverses horizontal movement. Horizontal BarChart uses Up/Down category and Left/Right
  segment series; Home/End bounds category. Skip missing values/hidden series deterministically.
- Pie/stack/sparkline: Left/Right, Home/End over a one-dimensional sequence. BarList/Funnel use
  existing row/step buttons with roving focus and orientation arrows, no redundant plot stop.
- Escape dismisses detail until a new movement; blur outside closes. Legend arrows move focus,
  Enter/Space activates once. No grid/application role or focus trap. Empty plots remain named
  without fabricated active points. SVG is aria-hidden and non-focusable; HTML owner is not.
- Announce series, formatted x/y once per committed keyboard point. Tooltip is role=tooltip,
  not an additional live region. Use one announcement channel; don't simultaneously update
  an auto-announcing described-by string and a second live region with identical text. Static
  instructions describe navigation; visual tooltip retains the readout. Agent steps suppress
  duplicate local announcements. Formatters shared with agent/fallback preserve raw numbers.

There is no APG chart pattern. Verify APG native/toggle buttons, disclosure, tooltip and
window-splitter-style separators individually; direct key tests cover chart navigation. Root
aria-label/labelledby names the data chart; derive from ChartTitle's id when composed in a frame.

Keep DS two-phase zoom in the first complete Line/Area twin: pointer drag creates a pending
inclusive range; Confirm/Enter calls existing onZoomChange once, Escape/outside cancels. The
consumer owns new data; no optimistic replacement. C4 adds +/- narrowing/widening around the
focused x, at least two points where possible, plus pending endpoint separators. Primitive
endpoint values are **indices**, aria-valuenow index, min/max index and aria-valuetext formatted
x. Arrows move one point, Shift ten, Home/End clamp without crossing, including uneven spacing.
One bindDrag owner per endpoint converts pixels to nearest data index; plot brush ignores events
owned by endpoints. No sizeHandle extension, fixed pixel step or competing pointerdown handler.
Use non-modal lab Popover confirmation, existing container support, holdExit and nested dialog
layer ordering. Refocus plot on cancel/confirm where appropriate. Empty/single charts refuse zoom.

Opt-in fallback: `Chart/internal/ChartDataTable.tsx`, `ChartDataTableRow.tsx` and
`Chart/lib/chartTableRows.ts` produce a native captioned table, closed disclosure, 100 rows per
page and previous/next controls. Cartesian columns = visible series; rows = x positions with
missing values shown as an em dash. Other charts show named items/steps, sparkline x/value.
Caption includes filtered/total counts; focus stays on disclosure/page control across updates.
No virtualization/table-twin dependency; agent readPoints can page all loaded data independently.

## Visual parity and DS oracle adaptations

Recharts SVG markup/classes are not the visual oracle for this replacement. Do not add fake
recharts classes solely to pass lookParity. Retain ordinary frame lookParity where appropriate;
all ten chart families additionally use the following rendered comparison as the default gate.

Create `Scripts/lab-a11y/charts-look.mjs` (PNG capture/comparison) and
`Scripts/lab-a11y/charts.visual.ts` (typed scenario registry). Wire them into the existing
`Scripts/lab-a11y.ts` run for selected completed chart twins and the full run. They use the same
served lab Storybook and Chromium infrastructure as axe/ARIA/key checks, locally and in CI;
a failed/missing screenshot comparison fails lab:a11y, it is not an optional report. Registry
coverage test lives at `Scripts/lab-a11y/charts.visual.test.ts` and is run explicitly in gate L.

For each shared story/state, capture the DS half and lab half at identical 320/640/960 CSS-pixel
chart widths, deviceScaleFactor 1, fixed viewport/fonts/date/timezone/data and light/dark theme.
Scope by lab/DS half test ids, show/capture each sequentially to avoid duplicate test-id hits,
await fonts and settled layout, disable animations only for these comparisons. Crop plot and
label/frame together; capture visible portal detail separately at its point-relative bounds.
Cover default, hover, selected, focus, empty/loading/filtered and narrow layouts when supported.
DS has no keyboard plot focus: compare new focus detail to the DS hover readout for the same
point and exclude only the new focus ring from the common-content image; separately assert its
visible ring/contrast/position. No general mask over axes, text, plotted data or tooltip.

Default threshold: pixelmatch per-pixel threshold **0.15**, differing-pixel ratio **<=0.005**
(0.5%) per crop, same dimensions with outer bounds within **1 CSS px**. Save expected/actual/diff
PNGs and numeric results on failure. This permits antialiasing, not changed scales or spacing.
Any intentional family exception requires a documented migration/evidence review, never an
automatic threshold increase. Deterministic geometry below is mandatory even if pixels pass.
A future perceptual metric can supplement these checks; it is not the default acceptance gate.

Create `Scripts/lab-chart-geometry.ts` to capture DS geometry from testid-rooted fixed stories
using a test-only selector map at `Scripts/lab-a11y/chart-oracle-selectors.ts`. Its output is
`Lab/components/Chart/tests/fixtures/ds-chart-geometry.json`: source SHA, Recharts version 3.10.1,
viewport/font/theme, input data/props, tick values/text/coordinates, path data, rects, arc
endpoints/angles and clip geometry. Read the real DS render, never compute expected values with
the new d3 helpers. Hand-review captures, commit fixtures, and recapture only on an explicit DS
baseline change. Geometry tests compare numeric ticks exactly, coordinates/rects within 0.5px,
normalized path command/control points within 0.5px and arc angles within 0.1 degree; existing
exact Funnel/sparkline/range oracles stay exact. Cover signed stacks, nonuniform x, null gaps,
explicit domains, duplicates, corners, density, zero/single/all-equal data and resize.
`Chart/lib/chartGeometry.ds.test.ts` consumes those fixtures; per-family pure helper tests cover
unrepresented edge cases. Don't compare unparsed path strings with different harmless rounding.

Coverage currently detects lookParity text in tests. In C1b extend `Lab/tests/coverage.test.ts`
so its look check accepts either existing lookParity or a completed chart registered in the
executable charts.visual registry, with required default/hover/focus/selected-or-passive states.
Add a unit regression that removing a chart registration fails coverage. Do not use a blanket
look exemption or a fake lookParity call. Existing non-chart detection stays unchanged.

The nine DS unit files below remain the behavioral/API oracle. Copy to the same lab-relative
path with `.ds.test.ts[x]`; production DS tests stay untouched. Imports of the implementation
change normally; renderer-specific harness/selector changes are allowed only in this ledger
and `Chart/tests/oracle-adaptations.md`. No assertion silently disappears or weakens.

| DS oracle | Recharts coupling and precise handling | Milestone |
| --- | --- | --- |
| `LineChart/LineChartRange.test.tsx` | ResponsiveContainer mock only: replace with test ResizeObserver fixture at the same 800x160; retain warnings, descriptions and props assertions. | C3a2 |
| `LineChart/LineChartRange.integration.test.tsx` | ResponsiveContainer and Tooltip mocks synthesize hoveredDatum. Replace sizing harness and drive the real twin hover/model fixture at that datum; preserve clip rects, line copy, color and tooltip-row expectations. Structural path/clip queries remain rooted at testids. | C3a2 |
| `LineChart/lib/dropEdgeGridLines.test.ts` | Recharts GridLineTypeFunctionProps and yAxis.scale/niceTicks input shape: test-only adapter converts that fixture to local plain axis geometry; retain expected booleans/line endpoints. No Recharts type in implementation. | C3a1 |
| `LineChart/lib/rangeGeometry.test.ts` | Pure math, no renderer coupling: unchanged assertions. | C3a1 |
| `ColumnChart/lib/resolveColumnWidth.test.ts` | Pure math, one title mentions Recharts' 90% fallback: preserve all expected widths. | C3b1 |
| `HorizontalBarStack/HorizontalBarStack.test.tsx` | No Recharts mock; one legacy header data-slot query becomes exact header testid query, same absent/present assertion. Preserve selection/formatting/forwarding tests. | C2a |
| `Metric/Metric.test.tsx` | Already custom SVG; retain viewBox, path[1], curves and order assertions. Legacy skeleton data-slot locators map to semantic testids, same counts. Whole file, including MetricSparkline, lands together. | C3c |
| `Funnel/Funnel.test.tsx` | Replace ResponsiveContainer mock with 240x172 ResizeObserver harness. Map svg.recharts-surface to the ribbon SVG testid, retain exactly-one-SVG assertion; map fill/skeleton data-slot queries to explicit part testids, same counts. Preserve cubic path/column geometry, focus, native button, formatting and sanitation assertions. | C2c |
| `Funnel/lib/funnelGeometry.test.ts` | Pure math: unchanged exact path/geometry expectations. | C2c |

`Chart/tests/chartResizeFixture.ts` owns test dimensions; `Chart/tests/chartOracleSelectors.ts`
owns twin testid mapping and verifies unique/count expectations. No monkeypatching querySelector
or testing an adapter that returns a constant instead of the actual twin. `data-slot` attribute
assertions may remain when they assert the DS contract, but no test uses it to locate a target.
Add `Chart/Chart.oracle-manifest.test.ts` to ensure every DS test title/assertion is accounted
for and every exception is named; label the files adapted or unchanged honestly. No whole-test
exemptions are planned. If an unforeseen Recharts assertion is inherently unportable, stop that
item for review with an equivalent stronger replacement; don't silently skip it.

All ten `DS/<Folder>/<Folder>.e2e.ts` files supply scenario titles. Mirror nonvisual cases in
`<Folder>.scenarios.test.tsx`; layout-dependent titles get why:'browser' entries backed by
real `Scripts/lab-a11y/charts.scenarios.ts` registrations. Put focus-point alignment through
resize/scroll/transformed ancestors, pointer-to-keyboard transfer, tooltip/legend transfer,
sync, stacking, zoom, reduced motion and fallback browser assertions there. Do not create an
inert DS `.browser.test.tsx`: its current Rstest runner does not discover that suffix.

## Migration rows and analytics

Append each heading and table below to `Lab/MIGRATION.md`. They are swap-planning rows, not
permission to change production DS. Every chart family records its own markup change; external
consumer counts remain not surveyed. Repeat applicable additive props in that folder's API.md.

## chart-api (Chart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Shared Recharts tooltip portal/styles → lab tooltip/autoPosition and React SVG support parts; frame classes retained | report selectors on internal tooltip; ChartPlot is additive | not surveyed |

## line-chart-api (LineChart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts SVG/classes → React SVG with owned axes/paths/clips; same data and callbacks | report recharts-* selectors, DOM refs and custom tooltip DOM assumptions | not surveyed |
| C2 | Hidden plot → named single keyboard focus owner; legend div → native toggle button | report tab order, element refs/event annotations | not surveyed |
| C3 | Recharts sync bus → twin sync bus; syncId/index/value/custom shape preserved among twins | report mixed twin/external-Recharts synchronization and replace sibling together | not surveyed |
| C4 | Pointer/confirm zoom → same contract plus keyboard pending endpoints and +/- path | none; additive parts | new API |
| C6 | Body accepting foreign Recharts children → DS/twin parts or consumer compositions of them | report imports from recharts used under Body; map supported parts manually | not surveyed |
| C5 | Consumer-only filteredKeys → optional controlled/uncontrolled change triad, label agent actions and closed opt-in showDataTable | none; additive | new API |

## area-chart-api (AreaChart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts area/stack SVG → React SVG/d3 area geometry, same standard/stacked data model | report renderer selectors; preserve stack order | not surveyed |
| C2 | Hidden plot/shared div legends → keyboard plot/native toggles; twin-only sync and additive keyboard zoom/filter/fallback/agent surface | report refs/tab order and mixed Recharts sync siblings; no required prop change | not surveyed |
| C3 | Foreign Recharts children under Body → twin-exported parts/compositions | report Recharts child imports for manual mapping | not surveyed |

## column-chart-api (ColumnChart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts columns/axes → React SVG rects/axes, same reversed stack order/width contract | report recharts-* selectors | not surveyed |
| C2 | Hidden plot/shared div legends → keyboard plot/native toggles; optional filter triad, fallback and agents | report refs/tab order; additions opt-in | not surveyed |
| C3 | Foreign Recharts children under Body → twin-exported parts/compositions | report Recharts child imports for manual mapping | not surveyed |

## bar-chart-api (BarChart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts horizontal plot → React SVG bands/rects/axes | report renderer DOM/selectors | not surveyed |
| C2 | Hidden plot → category/series keyboard plot and native legend toggles; optional filter/fallback/agents | report tab order/ref types; no new sync/zoom | not surveyed |
| C3 | Foreign Recharts children under Body → twin-exported parts/compositions | report Recharts child imports for manual mapping | not surveyed |

## pie-chart-api (PieChart)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts pie SVG → React SVG/d3 arcs; totals/emphasis semantics retained | report renderer DOM/selectors | not surveyed |
| C2 | Div action legend/hover-only detail → native toggles/slice keyboard detail; optional selection triad/fallback/agents | report ref/event types and tab order | not surveyed |

## horizontal-bar-stack-api (HorizontalBarStack)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | CSS segment markup → React SVG rects with the same proportions and HTML labels | report segment element selectors/ref assumptions | not surveyed |
| C2 | DS Tooltip/actionable div → one lab detail/native toggles and keyboard segments; optional emphasis triad/fallback/agents | report tab order/ref types; onSelect arity retained | not surveyed |

## bar-list-api (BarList)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | CSS bar markup → React SVG scaled rect per row; HTML text preserved | report bar element selectors | not surveyed |
| C2 | Actionable div row → native button with roving keys and full forwarding; optional fallback/agentLabel | report refs/events/tab order; passive rows unchanged | not surveyed |

## funnel-api (Funnel)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Recharts ribbon container → React SVG with the same cubic paths/title cells | report recharts-* DOM selectors | not surveyed |
| C2 | Native step buttons → retained with roving navigation/model readout; optional fallback/agentLabel | report tab order only | not surveyed |

## metric-api (Metric)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| C1 | Existing custom sparkline SVG → owned React SVG geometry, aria-hidden SVG inside named focus owner; static Metric unchanged | report plot wrapper/ref assumptions; path/viewBox parity retained | not surveyed |
| C2 | Pointer-only detail → keyboard point detail; optional fallback/agentLabel and bounded model reads | report tab order; additive props | new API |

The sections above can be pasted into the ledger as written. Add one eventual migrator
entry per breaking component at swap,
including report-only DOM/semantics changes; no codemod for optional new props.

`Chart/ANALYTICS_GAPS.md` inventories frame, plot, legend, item/step, tooltip, zoom endpoint and
confirm, fallback and generated segment seams, linked from each API.md. Consumer data/aria/
handlers/ref on interactive exported parts reach the actual focusable node. Root frame attrs
stay on the frame; do not pretend they annotate an internal segment. Preserve honest closed
segment/generated-legend gaps with callback workaround, owner and next decision point. No
analytics-specific prop invention or blanket stopPropagation. Test TestIdProvider/useTestId
cascade, explicit overrides and no automatic id without a root id. Tests locate by data-testid,
never data-slot; roles may assert accessibility semantics. Use current checkComponent parts
fixtures and consumer preventDefault tests.

Stories are paste-ready usage, no local/shared JSX components or module-level JSX helpers.
Use inline compositions and current iteration parts. Mirror post-#609 DS story bodies and inline
data with lab-ds-halves; no imports of a DS stories module. Overlay/fallback/zoom stories start
closed. `Chart/Overview.stories.tsx` mirrors the integrated showcase at C5 after all twins exist.

## Reviewable milestones and gates

Each named substep is a reviewable commit/PR-sized unit, with source, tests and docs. A folder's
index.ts lands only when that whole twin's DS API, scenarios, analytics/testids and visuals are
ready; before then develop directly imported private geometry/parts without that root barrel.
No partial Metric twin and no temporary chart scenario exemptions: Metric and Sparkline land
together. PENDING_TWINS remains empty. This differs from Table's explicitly temporary backlog.
The look-registry coverage extension is in C1b before the first renderer twin.

| Step | Owned files and tests | Acceptance / gates |
| --- | --- | --- |
| C1a Primitive | B chartPrimitive/types/navigation/agent, React parts, fixture/pattern exemption, root/react exports, stories/mdx/guide, size cases | Abstract model keys/RTL/refusal/read-only item tests; no d3 import; B+P+A primitive axe. |
| C1b Frame and test infrastructure | Lab Chart frame/private hover-card/delta/tooltip parts, formatter hook/withTimezoneChip, API/stories/docs, shared contexts; package.json/lockfile; dependency/oracle manifest tests; visual runner/registry, coverage look alternative, geometry capture | Chart frame scenarios and screenshots green; no static Metric. B+L+A Chart; capture DS fixture baseline before drawing changes. |
| C2a Simple bars | Complete BarList and HorizontalBarStack, model registration and proportion/rect helpers, stack DS oracle | Percentages/sanitation/select emphasis and native control forwarding; all own scenarios registered, both barrels together with tests. B+L+P+A these twins. |
| C2b Pie | Complete PieChart, piePointAnchor/pieGeometry helpers/tests, motion driver | Arc angles/rounding/sweep/reduced motion, center/plural rules/legend and keyboard anchor. B+L+P+A PieChart. |
| C2c Funnel | Complete Funnel, retained funnelGeometry and exact DS oracles, title-step model registration | Two-column/skeleton paths, focus precedence and controlled step actions, screenshot parity. B+L+P+A Funnel. |
| C3a1 Cartesian math | Chart layout/scales/ticks/domain/stack/hit-test helpers and registry, useChartSize, ChartSvg, captured geometry tests, range/dropEdgeGridLines oracle adapters | Pure and observed math matches DS fixed data; no LineChart index yet. B+L+P; browser size/fixture tests through charts.scenarios. |
| C3a2 Line | Complete LineChart parts/context including existing Range and pointer Zoom APIs, hover/sync/anchor bridge, both range oracles, API/analytics/scenarios | Entire existing Line API is usable when barrel appears; existing zoom not postponed to C4; all same-title scenarios pass. B+L+P+A LineChart. |
| C3a3 Area | Complete AreaChart using shared parts and stack geometry | Standard/stacked, shared zoom/sync, negative/missing data and focus endpoints. B+L+P+A AreaChart. |
| C3b1 Column | Complete ColumnChart and resolveColumnWidth oracle | Reversed order, width/ruler, axes, filtering and segment-centre anchors. B+L+P+A ColumnChart. |
| C3b2 Bar | Complete BarChart, horizontal axis geometry and tooltips | Category/series navigation, negative/stacked layout and all Bar scenarios. B+L+P+A BarChart. |
| C3c Metric | All Metric parts including MetricSparkline, sparklineGeometry, entire Metric.ds.test.tsx and scenarios | No half-exported Metric; path/viewBox exact tests, formatting and pointer/keyboard detail. B+L+P+A Metric. |
| C4 Keyboard zoom | Chart primitive endpoint logic/parts tests, LineChartZoomStart/End, zoomRange helpers and browser scenarios; additive to already-working Line/Area pointer zoom | Irregular x, Shift ten, no crossing, single commit, cancel/refocus, nested dialogs, no sizeHandle changes. B+L+P+A LineChart AreaChart. |
| C5 Fallback and closure | ChartDataTable/row helpers/tests; every root opt-in, agent integration tests, all API/living docs/migration rows, Overview showcase, coverage exclusion removal, authoritative reports | All ten discovered and complete; default closed/absent, bounded paging, measured bundle wins, full B+L+P+A after Table integration. |

C1a → C1b; C2 and C3 may be done sequentially in either order after infrastructure. Cartesian
math precedes Line → Area/Column/Bar; C4 follows Line/Area, C5 follows all. Do not export stub
parts for future milestones. Every introduced twin passes coverage in its own milestone even
while the blanket Charts title exclusion still exists for not-yet-built folders.

Gate commands (run before each implementation commit; never pnpm test watch mode):

- Bootstrap: root `pnpm install --frozen-lockfile`, `pnpm build:configs`. Dependency-changing
  C1b updates the lockfile first, then verifies a frozen install.
- **B:** in B, `npx rstest run`; run filtered B typecheck and changed-file `pnpm biome check`
  in parallel with independent tests. Then filtered B build, check:types, compiler:audit,
  docs:check and size. At closure include check:packed. Stories/docs snippets/coverage run in
  this suite; don't exempt the new primitive from it.
- **L:** after B build, in design-system `npx rstest run src/lab src/patternBaseline.test.tsx`,
  `npx rstest run scripts/metadata/__tests__`, and the new
  `npx rstest run scripts/lab-a11y/charts.visual.test.ts`. Run DS typecheck/compiler:audit in
  parallel with independent tests; then check:closure and size:twins, DS build followed by
  check:no-lab. Also run `npx rstest run scripts/check-no-lab.test.ts`. Run
  `pnpm exec tsx scripts/lab-ds-halves.ts --write <story-path>`, inspect, then --check.
  The real metadata story-components test includes jsxHelpers and scans lab; no bespoke
  story-source tests, new ALLOWED or SHARED_ALLOWED entries. It runs against post-#609 sources.
- **P:** `pnpm --filter @wallarm-org/behaviors test:browser` for chart pointer/scroll interaction.
  Put foundation hot-path regressions in `B/src/primitives/chart/chart.browser.test.tsx`
  (B's browser config discovers it); real SVG/anchor/resize assertions run in A's registry.
- **A:** rebuild B, serve B storybook on 6008 and DS storybook:lab on 6007; wait for index/iframe
  HTTP readiness. Run `STORYBOOK_URL=http://localhost:6007 pnpm --filter @wallarm-org/design-system
  lab:a11y Chart AreaChart BarChart BarList ColumnChart Funnel HorizontalBarStack LineChart Metric PieChart`
  at C5; earlier steps pass only their completed folder names. This includes screenshots,
  geometry browser scenarios, axe, ARIA and keys. Full lab:a11y after integration writes the
  tracked report. Separately, from repo root run
  `STORYBOOK_URL=http://localhost:6008 node scripts/check-axe.mjs packages/behaviors/stories --root packages/behaviors`
  for primitive stories. lab:a11y does not cover those pages. Exit 3 means missing infrastructure,
  not success; no supplied chart may be silently skipped.

Accepted ARIA differences go narrowly in `Scripts/lab-a11y/accepted.ts` after observing them:
new keyboard plot/button/disclosure semantics are deliberate, an extra axe violation is not.
No screenshot masking or accepted entry may hide a missing interaction.

## Bundle evidence and budgets

Measured 2026-12-22 with the existing `Scripts/size-twins.ts` algorithm: namespacePage per DS
barrel, bundleFiles with pluginReact({reactCompiler:true}), concatenate all eager/lazy output,
gzip bytes, React/Floating UI external. The existing script discovers lab twins only; this
research invoked its same bundle helpers for currently absent chart twin rows. DS runtime chart
sources are identical between the spec checkout and fba61751f; changed stories don't affect size.
These are actual DS measurements, not estimates of completed twins:

| Folder | Current DS gzip bytes | New full-twin ceiling (gzip bytes) |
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

The selected d3 math bundle measured **16,730 bytes gzip** using scaleLinear/Band/Point/Time,
line/area/arc/pie/stack, curveLinear/MonotoneX/Step, stackOffsetDiverging, extent/bisector/ticks
and interpolateNumber. This is a measured shared math envelope, not ten copies or a prediction
of the full twin. Estimate 35–60k for full renderer twins including behaviors/formatters/parts;
large Recharts-backed families should each shrink at least 30%, with these ceilings aiming
higher. Small CSS/custom-SVG charts may grow for keyboard/agent features; expose that cost.

In C1b add `Scripts/chart-size-budgets.json` with the ceilings, and extend size-twins.ts to print
actual chart budget/headroom plus fail when a **discovered completed** chart exceeds its ceiling.
Other twins retain the existing reporting behavior. At C5 require all ten budget entries were
measured (no skipped missing twin), and the six heavy families each <=70% of their then-current
DS bundle. Re-measure DS on the final integrated baseline; investigate changed dependencies,
not silently raise ceilings. Add BASIC representative exports per family, preserve Table's
BASIC discovery edit. Keep full, basic and lazy measurements; fail a hidden Recharts import even
if a size total fits. No estimate can replace this final measurement.

B's separate budgets remain entry/parts <=3%, selected exports <=2%. Add measured react/chart
budget and ChartPlot/ChartLegendItem selected-export/CLOSURE cases in `B/scripts/size.ts`;
check root/react/unrelated leaf deltas and pure factories. New intentional budget entries are
measured with size --update, not padded for future growth. DS check:closure must prove a chart
part can't import another chart family or Recharts unnecessarily. Generated doc parts/pages
stay <=15,000 bytes and llms.txt <=6,000; move longer explanation to the handwritten guide.

## Coordination and merge order

Table integrates first; Charts rebases onto that integration before its final full gates. The
sessions have no component dependency on one another. Merge shared maps by entries and rerun
generators; don't choose ours/theirs for entire files.

| Shared surface | Charts owns | Table / reconciliation |
| --- | --- | --- |
| `Lab/tests/coverage.test.ts` | C1b registered screenshot alternative to look check with regression; C5 remove Charts title exclusion | Preserve Table discovery assertion and NO_TWIN removal; PENDING_TWINS stays empty. |
| `Lab/tests/coverageExemptions.ts`, `agentViewExemptions.ts` | Chart browser-title entries backed by charts.scenarios; no broad chart agent/look exemption | Preserve Table's temporary shrink-only entries during parallel work; ensure they are empty by its T7, never reintroduce them. |
| `Lab/MIGRATION.md` | Ten chart-family sections above | Preserve table-api; DataTable recipe changes belong in recipe API only. |
| `B/size-budget.json` | chart entry/parts/selected export measurements | Rebuild merged B and recompute Table foundation deltas too. |
| `B/src/tests/fixtures.ts`, `coverageExemptions.ts`, `B/stories/agentViewExemptions.ts` and story agent tests | chart fixture, pattern reason, RTL keys and actual agent story coverage | Charts only; Table has lab-local primitive, no new B fixture. |
| `B/src/index.ts`, `react/index.ts`, docs model, `B/scripts/size.ts` | chart exports/docs discovery and closure entries | Charts only; preserve existing foundation exports. |
| `Scripts/lab-a11y/{scenarios,accepted}.ts`, `Scripts/lab-a11y.ts` | charts.scenarios/visual imports, chart key dispatch, screenshot execution | Preserve Table imports/keys/accepted entries. Runner path is beside the directory, not inside it. |
| `Scripts/lab-a11y/charts*.{ts,mjs}`, `Scripts/lab-chart-geometry.ts`, chart-size-budgets.json | Charts exclusively | No Table edits. |
| `Scripts/{check-closure,size-twins}.ts`, dsFolder.test.ts, lab-a11y/pairs.test.ts | Chart cases/budgets; no chart discovery rewrite | Preserve Table replacing Table/EditableCell with Table, including its nested pairing regression. |
| `Scripts/noLabProblems.ts`, `Scripts/check-no-lab.test.ts` | Extend direct-math publication guard | Charts only; preserve all existing lab/behaviors checks. |
| `packages/design-system/package.json`, `pnpm-lock.yaml` | Named math/types/visual devDependencies and required runner scripts only | Table adds no dependency; keep unrelated lock entries unchanged. |
| `B/docs/**`, `B/dist/metadata/**` | Rebuild; ignored, never edit/commit | Merged build is authoritative. |
| `docs/superpowers/specs/2026-12-03-agent-toolkit-phase4/a11y-parity.md` | C5 regenerate and commit full combined report including chart visuals or linked visual artifact summary | Table commits full-run report at T7; don't hand-merge reports, rerun after rebase. |
| sizeHandle.ts/tests, agent.ts, Lab/lib/formatDateTime.ts | Neither session edits these | Index zoom avoids the former proposed sizeHandle largeStep work. |
| reorder/gridFocus, Table/EditableCell, DataTable, its recipe tests and two behavior MDX pages | No Charts edits | Table exclusively. |

## Corrections, risks and remaining questions

The roadmap's SimpleCharts layout is obsolete; ten top-level folders and Bar/Funnel/Sparkline
are in scope. ChartDelta exists privately and MetricDelta wraps it. Date formatters already
exist in the lab, while the provider is a safe DS leaf. Area already supports shared zoom;
Column/Bar lack filter/sync/zoom props. Pie/stack selection is emphasis. DS plots mix Recharts,
CSS and custom SVG; this design deliberately replaces their renderers where needed. The
installed Recharts 3.10.1 scale hooks exist, but the new user decision supersedes using them.
Query returns 50 label items with from; agent actions are static and set* has goal semantics.
The real post-#609 story gate replaces the previous spec's bespoke missing-gate workaround.
Coverage excludes Charts by title, not pending entries; every new folder immediately owes its
full scenarios. Iteration parts, held overlay exit and current checkComponent checks are real.

Largest risk is approximating Recharts tick/curve/layout policies. Capture DS values first,
then require geometry plus screenshots; d3 defaults alone aren't proof. Registration and size
updates can churn or flash: stable descriptors, one frame/version, withheld invalid anchors and
StrictMode/browser tests constrain it. Sync can echo and pointer can steal focus: one source
controller and source/version guards. Canvas metrics differ across fonts/platforms: pin browser
fonts and invalidate after fonts.ready. React SVG changes consumer selectors/ref assumptions:
explicit per-family migration rows and adapted-oracle ledger make that visible. Small-chart
bundle growth is real: separate budgets show the tradeoff instead of hiding it in a total.

No implementation-blocking product questions remain. External consumer counts, app-specific
JSX labels and external Recharts sync integrations cannot be inferred here; mark counts not
surveyed, require agentLabel where needed, and record the mixed-renderer sync boundary for the
swap audit. Screenshot/geometry tolerances above are the default; an observed intentional visual
change must be reviewed with evidence, not treated as an unanswered design question.
