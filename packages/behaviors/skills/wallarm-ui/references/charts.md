# Build a chart

A chart DS doesn't ship is three layers on `@wallarm-org/behaviors`:

1. **Data utilities** turn your rows into a model, a table of rows (series) by columns (x values).
2. **Layouts** turn the model and the plot's size into geometry: scales, stacks, ticks, gutters.
3. **Chart parts** draw the geometry as SVG and add the keys, the pointer, a screen reader readout, the tooltip, the legend and the agent surface.

You ship a compound component built from the parts and the DS chart recipes. Its consumers write one utility call and parts, nothing else. The full API is in `node_modules/@wallarm-org/behaviors/docs/primitives/chart.md`.

## 1. Does DS ship it?

`LineChart`, `AreaChart`, `BarChart`, `ColumnChart`, `PieChart`, `BarList` and `HorizontalBarStack` are DS components: use them (MCP `get_component`) and stop here.

## 2. Shape the data with one utility

| Your data | Utility |
|---|---|
| Wide rows: one a x, a column a series | `rowsToSeries(rows, { x: 'hour', series: { attacks: 'Attacks' } })` |
| Long rows: one a x and category | `pivotSeries(rows, { x: 'day', by: 'type', value: 'count' })` |
| Raw events with a time | `bucketByTime(events, { at: 'at', every: '5 minutes', by: 'path' })` |
| Cells of x by y (a heatmap, lanes) | `rowsToMatrix(rows, { x: 'hour', y: 'day', value: 'count' })` |
| Too many series or categories | `top: 5` on a utility, or `topN(model, 5)`: the rest fold into `Other` |

What they infer, each with its override:

- **x type**: every x a Date or an ISO string (`2026-03-08`, `2026-03-08T14:00Z`) is `time`, every x a number is `number`, the rest are categories (`xType`). A date-only string is a local midnight (UTC with `utc`).
- **Time labels**: by what the times are, never a fixed hour count: all midnights or a day apart read `Mar 8` (a 23-hour day across a daylight-saving change too), a month apart `Mar 2026`, under a day `14:00`, and `Mar 8, 14:00` once they span days, so the tooltip and the readout never repeat a label. `bucketByTime` labels by its interval, one bucket included.
- **Order**: time and numbers ascending, categories first seen (`sort: false`, `xOrder`); pivoted series by total, largest first (`order`).
- **Repeats**: wide rows keep the last row for a repeated x; long rows, events and cells are summed.
- **Missing is never zero**: null, undefined and NaN stay missing, the line breaks and the keys skip it. A count fills absent pairs with 0 (`fill`).
- **Labels and colors**: a series reads its key unless you name it (`{ attacks: { label: 'Attacks', tone: 'green' } }`); `tone` is a `chartColorRecipe` color, else the palette goes by index.

Call it in render: React Compiler memoizes it on its inputs.

## 3. Pick the layout

- Series over x (lines, areas, bars, stacks, a mix): `cartesianLayout`. A time x lays out on a time scale; anything else on bands, so lines and bars share column centers. Options: `stacked`, `grouped` (bars side by side: the band is sliced in the layout, so the bar the pointer is on is the one outlined), `only` (the series `stacked` or `grouped` takes: a line over them keeps its value), `x.scale` (`'point'` for edge-to-edge lines, `'linear'` for a continuous number), `y.domain`, `y.zero`, `margin: 0` for a sparkline.
- Cells: `matrixLayout`. A hidden row leaves no gap; `intensity` shades each cell by its value.
- Neither: write one (step 6).

Both leave gutters for the tick labels and thin the x labels to fit, so nothing overlaps the legend or each other.

## 4. Build the compound from parts

One part a file, named `<Name>Chart<Part>`, styled only by recipes. This is the DS lab's `DataChart` kit, cut to its core:

```tsx
import { use, createContext, useId, useLayoutEffect, useState, type ComponentProps, type Dispatch, type SetStateAction } from 'react';
import { type CartesianOptions, type ChartModel, cartesianLayout, matrixLayout } from '@wallarm-org/behaviors';
import { ChartLegend, ChartLegendItem, ChartLine, ChartPlot, ChartRects, ChartRoot, ChartRows, ChartSurface, ChartTooltip, ChartTooltipItems, useChartState } from '@wallarm-org/behaviors/react';
import { chartAxisClasses, chartBarClasses, chartDotClasses, chartLegendClasses, chartLegendItemClasses, chartLineClasses, chartPlotClasses, chartSeriesColor, chartSurfaceClasses, chartTooltipClasses, chartTooltipRowClasses, cn, focusRingClasses } from '@wallarm-org/design-system/recipes';

// AttacksChartContext.ts: the layout options, and the bar series the marks report.
export const AttacksChartContext = createContext<{ stacked?: boolean; bars: Record<string, string[] | null>; setBars?: Dispatch<SetStateAction<Record<string, string[] | null>>> }>({ bars: {} });

// AttacksChart.tsx: the root. Several series read a whole column as the keys walk.
export function AttacksChart({ data, stacked, className, ...props }: Omit<ComponentProps<typeof ChartRoot>, 'model'> & { data: ChartModel; stacked?: boolean }) {
  const [bars, setBars] = useState<Record<string, string[] | null>>({});
  return (
    <AttacksChartContext value={{ stacked, bars, setBars }}>
      <ChartRoot model={data} readout={data.rows.length > 1 ? 'column' : 'point'} crossBy={stacked ? 'reverse' : 'value'} {...props} className={cn('relative flex flex-col gap-12', className)} />
    </AttacksChartContext>
  );
}

// AttacksChartPlot.tsx: the tab stop; its children are the marks.
export function AttacksChartPlot({ className, children, ...props }: Omit<ComponentProps<typeof ChartPlot>, 'layout'>) {
  const { stacked, bars } = use(AttacksChartContext);
  // Bars stack or stand side by side; a line keeps its own value. (The lab's `arrangeMarks`.)
  const marks = Object.values(bars);
  const only = marks.length && marks.every(series => series !== null) ? marks.flatMap(series => series ?? []) : undefined;
  const layout = (model: ChartModel, size: { width: number; height: number }, rows: readonly number[]) =>
    model.shape === 'cells' ? matrixLayout(model, size, rows) : cartesianLayout(model, size, rows, { stacked, grouped: !stacked && marks.length > 0, only });
  return (
    <ChartPlot {...props} layout={layout} className={cn(chartPlotClasses, className)}>
      <ChartSurface className={chartSurfaceClasses}>{children}</ChartSurface>
    </ChartPlot>
  );
}

// AttacksChartLine.tsx: a line a series, in its color.
export function AttacksChartLine({ series, className }: { series?: string | string[]; className?: string }) {
  return (
    <ChartRows only={series}>
      {row => <ChartLine key={row.key} row={row.key} className={cn(chartLineClasses, chartSeriesColor(row), className)} />}
    </ChartRows>
  );
}

// AttacksChartBars.tsx: tells the plot its series before paint (the lab's `useDataChartMark`),
// so the layout stacks or slices the band for them: drawing and hit-testing share the boxes.
export function AttacksChartBars({ series }: { series?: string | string[] }) {
  const { setBars } = use(AttacksChartContext);
  const id = useId();
  const keys = series === undefined ? null : [series].flat().join('\n');
  useLayoutEffect(() => {
    setBars?.(bars => ({ ...bars, [id]: keys === null ? null : keys.split('\n') }));
    return () => setBars?.(({ [id]: _, ...rest }) => rest);
  }, [setBars, id, keys]);
  return (
    <ChartRows only={series}>
      {row => <ChartRects key={row.key} row={row.key} className={cn(chartBarClasses, chartSeriesColor(row))} />}
    </ChartRows>
  );
}

// AttacksChartLegendItem.tsx and AttacksChartLegend.tsx: the legend fills itself.
export function AttacksChartLegendItem({ row, className, ...props }: ComponentProps<typeof ChartLegendItem>) {
  const index = useChartState(state => state.model.rowIndex(row));
  const series = useChartState(state => state.model.rows[index]);
  return (
    <ChartLegendItem row={row} {...props} className={cn(focusRingClasses, chartLegendItemClasses, className)}>
      <span aria-hidden='true' className={cn(chartDotClasses, 'shrink-0 bg-current', chartSeriesColor({ index, tone: series?.tone }))} />
      {series?.label}
    </ChartLegendItem>
  );
}
export function AttacksChartLegend({ className, children, ...props }: ComponentProps<typeof ChartLegend>) {
  return (
    <ChartLegend {...props} className={cn(chartLegendClasses, className)}>
      {children ?? <ChartRows all>{row => <AttacksChartLegendItem key={row.key} row={row.key} />}</ChartRows>}
    </ChartLegend>
  );
}

// AttacksChartTooltip.tsx: fills itself; the rows say what the readout says.
export function AttacksChartTooltip({ children, className, ...props }: ComponentProps<typeof ChartTooltip>) {
  return (
    <ChartTooltip {...props} className={cn(chartTooltipClasses, 'z-30', className)}>
      {children ?? (
        <ChartTooltipItems>
          {point => (
            <div key={point.pointKey} className={chartTooltipRowClasses}>
              <span className={cn(chartDotClasses, 'absolute top-4 left-0 bg-current', chartSeriesColor({ index: point.address.row, tone: point.tone }))} />
              <span className='min-w-0 truncate'>{point.rowLabel}</span>
              <span className='ml-auto shrink-0 font-medium'>{point.valueText}</span>
            </div>
          )}
        </ChartTooltipItems>
      )}
    </ChartTooltip>
  );
}
```

The axes, the grid, the cursor and the marker are one line each: `ChartAxis side='bottom'` and `side='left'` with `chartAxisClasses`, `ChartGrid` with `chartGridLineClasses`, `ChartCursor` with `chartCursorClasses`, `ChartMarker` with `chartMarkerClasses`. `ChartArea` with `chartAreaClasses` fills a series down to its baseline; `ChartRects` with `chartCellClasses` draws a heatmap's cells.

## 5. Check the consumer markup

```tsx
const traffic = rowsToSeries(rows, { x: 'hour', series: { attacks: 'Attacks', blocked: 'Blocked' } });

<AttacksChart data={traffic} label='Attacks and blocks per hour'>
  <AttacksChartLegend />
  <AttacksChartPlot>
    <AttacksChartXAxis />
    <AttacksChartYAxis />
    <AttacksChartBars series='attacks' />
    <AttacksChartLine series='blocked' />
  </AttacksChartPlot>
  <AttacksChartTooltip />
</AttacksChart>
```

One utility call, no intrinsic element (`svg`, `path`, `div`), no render function and no transformed data. If the consumer needs one, a part is missing: add it to the compound.

## 6. A kind no layout covers

Ranges on lanes, a bullet, a timeline: write `<kind>Layout(model, size, rows): ChartGeometry` and pass it to your plot's `layout`. The primitive never changes. The contract:

- `plot` comes from `chartGutters(size, { left, bottom })`, the tick labels from `formatTimeTicks` or `thinTicks`, and `fitTicks` drops a time tick whose label would run onto the frame, so the axes look like the others.
- `pick` returns the mark **under** the pointer first (a range containing it, a bar's box), and only then the nearest one: never the nearest start while the pointer sits on another mark.
- `box`, `point` and `locate` return null for a hidden row and a missing value.
- y counts **visible positions** (`rows.indexOf(row)`), never model indexes: a hidden row leaves no gap.
- `pick` reads no DOM and allocates nothing per call: precompute arrays when the geometry is built.
- Pin pixels in a unit test.

`ChartRects` and `ChartAxis` draw from it as they do from the built-in layouts; `useChartGeometry()` hands it to a mark of your own. Up and Down cross to a sparse row's nearest column, so lanes need no key code. The lab's `IncidentLanes` is the worked example: `rowsToMatrix(incidents, { x: 'start', y: 'service', value: duration })`, a short `rangeLayout` and six small parts. A cell is a lane and a start, so two incidents of one service with the same start sum their durations: key x by an incident id when starts can repeat.

## Rules

- **Name it.** `label` on the root names the chart and its plot; the legend is named `Series` unless you name it.
- **The drawing is `aria-hidden`**, the tooltip too: the plot's readout is what a screen reader hears, and the tooltip shows the same words.
- **No tab stop and no handler on a mark**: the plot is the chart's one tab stop and pointer surface.
- **Pointer moves don't render.** The cursor and the marker move by the `--chart-x` and `--chart-y` the chart paints; never put the active point in React state.
- **Test it** like a component ([testing.md](testing.md)): focus the plot, press Right Arrow, read the cell `aria-activedescendant` names, check the tooltip says the same and that the agent can `showPoint`.
