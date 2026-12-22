# Build a chart

A chart DS doesn't ship (a heatmap, a time series with gaps, stacked columns of your own) is three layers on `@wallarm-org/behaviors`: a **model** (the data as rows by columns), a **layout** (where each point is drawn, from dependency-free scales) and the **Chart parts** (keys, pointer, screen reader readout, tooltip, legend, agent). You draw every pixel in SVG; the chart reads your geometry only through the layout, so the drawing and the hit-test share one source. Read `node_modules/@wallarm-org/behaviors/docs/primitives/chart.md` for the full API.

## 1. Model

- `seriesModel(data, { x, series, formatX, formatValue })`: a row a series, a column a datum. Lines, areas, columns, bars. A Date `x` becomes its time in `column.raw`; `formatX` gets the Date. Keep `x` unique.
- `cellModel(cells, { x, y, value, xOrder, yOrder })`: a row a distinct `y`, a column a distinct `x`. Heatmaps, matrices.

A null, undefined or NaN value is missing: the line breaks, the keys skip it, nothing reads it as zero.

## 2. Layout

Declare a named `buildLayout(size, model, rows)` before `return` and pass it to `ChartPlot`'s `layout`. `rows` are the visible rows: build scales over them so a hidden series rescales the chart. Return `cartesian(…)` or `cells(…)`, and put the scales on it with `Object.assign`: they reach the render function as `layout.x`, `layout.y`.

| Chart | x | y | layout |
|---|---|---|---|
| Line over categories | `pointScale(n, [0, w]).center` | `linearScale(extent, [h, 0], { zero: true, nice: 4 })` | `cartesian` |
| Time series | `timeScale([first, last], [0, w])` over `column.raw` | `linearScale` | `cartesian` |
| Columns | `bandScale(n, [0, w])`, `bandwidth` | `linearScale` | `cartesian` with `bandwidth` |
| Stacked | `bandScale` | `linearScale([st.min, st.max], …)` over `stack(…, { rows })` | `cartesian` with `stack`, `snap: 'point'` |
| Heatmap | `bandScale(columns)` | `bandScale(rows.length)` | `cells` |

Axis ticks: `layout.y.ticks(4)`, and on a time scale `layout.x.ticks(6)` (round minutes, hours, days, months; a local day tick stays at midnight across daylight saving). A heatmap's y band counts **visible positions**: draw a row at `layout.y(row.position)`, never `row.index`. Values with negatives stack with `offset: 'diverging'`.

## 3. Parts and the DS look

```tsx
import { cartesian, type ChartModel, extent, linearScale, linePath, pointScale, seriesModel } from '@wallarm-org/behaviors';
import { ChartCursor, ChartLegend, ChartLegendItem, ChartPlot, ChartRoot, ChartRows, ChartSeries, ChartTooltip, ChartTooltipItems } from '@wallarm-org/behaviors/react';
import { chartColorRecipe, chartCursorClasses, chartDotClasses, chartGridLineClasses, chartLegendItemClasses, chartTooltipClasses, chartTooltipRowClasses, cn, focusRingClasses } from '@wallarm-org/design-system/recipes';

const COLORS = ['blue', 'brand', 'green'] as const;
const color = (row: number) => chartColorRecipe({ color: COLORS[row % COLORS.length] });

export function AttacksChart({ data }: { data: { hour: number; attacks: number; blocked: number }[] }) {
  const model = seriesModel(data, {
    x: d => d.hour,
    formatX: hour => `${hour}:00`,
    series: [
      { key: 'attacks', label: 'Attacks', value: d => d.attacks },
      { key: 'blocked', label: 'Blocked', value: d => d.blocked },
    ],
  });
  const buildLayout = (size: { width: number; height: number }, m: ChartModel, rows: readonly number[]) => {
    const x = pointScale(m.columns.length, [0, size.width]);
    const values = rows.flatMap(r => m.columns.map((_, c) => m.value(r, c)));
    const y = linearScale(extent(values) ?? [0, 1], [size.height, 0], { zero: true, nice: 4 });
    return Object.assign(cartesian(m, { x: x.center, y, visibleRows: rows }), { x, y });
  };
  return (
    <ChartRoot model={model} label='Attacks per hour' readout='column' className='flex flex-col gap-12'>
      <ChartLegend aria-label='Series' className='flex gap-6'>
        <ChartRows all>
          {row => (
            <ChartLegendItem key={row.key} row={row.key} className={cn(focusRingClasses, chartLegendItemClasses)}>
              <span aria-hidden='true' className={cn(chartDotClasses, 'bg-current', color(row.index))} />
              {row.label}
            </ChartLegendItem>
          )}
        </ChartRows>
      </ChartLegend>
      <ChartPlot layout={buildLayout} className={cn(focusRingClasses, 'relative h-240 rounded-8 [&>svg]:absolute [&>svg]:inset-0 [&>svg]:overflow-visible')}>
        {({ width, height, layout }) => (
          <>
            <svg width={width} height={height} aria-hidden='true'>
              {layout.y.ticks(4).map(tick => (
                <line key={tick} x1={0} x2={width} y1={layout.y(tick)} y2={layout.y(tick)} className={chartGridLineClasses} />
              ))}
              <ChartRows>
                {row => (
                  <ChartSeries key={row.key} row={row.key} asChild>
                    <path
                      fill='none'
                      stroke='currentColor'
                      strokeWidth={2}
                      className={cn(color(row.index), 'data-dimmed:opacity-30')}
                      d={linePath(model.columns.map((_, c) => {
                        const v = model.value(row.index, c);
                        return v === null ? null : [layout.x.center(c), layout.y(v)];
                      }))}
                    />
                  </ChartSeries>
                )}
              </ChartRows>
            </svg>
            <ChartCursor className={chartCursorClasses} />
          </>
        )}
      </ChartPlot>
      <ChartTooltip className={chartTooltipClasses}>
        <ChartTooltipItems>
          {point => (
            <div key={point.pointKey} className={chartTooltipRowClasses}>
              <span className={cn(chartDotClasses, 'absolute top-4 left-0 bg-current', color(point.address.row))} />
              {point.rowLabel}
              <span className='ml-auto'>{point.valueText}</span>
            </div>
          )}
        </ChartTooltipItems>
      </ChartTooltip>
    </ChartRoot>
  );
}
```

Marks a person can hover one by one (columns, stack segments, heatmap cells) go in `ChartCells` inside `ChartRows`, each a `ChartPoint` `asChild` on its `rect`: it carries `data-active`, `data-dimmed` and `data-missing` for your classes. Ship the chart as parts, like any component: a styled root, plot, legend item, tooltip row and mark, one file each.

## Rules

- **Name it.** `label` on the root names the chart and its plot; name the legend with `aria-label`.
- **Your drawing is `aria-hidden`**, the tooltip too: the plot's readout is what a screen reader hears, and the tooltip shows the same words.
- **Never add a tab stop** inside the plot, nor handlers on marks: the plot is the chart's one tab stop and pointer surface.
- **Pointer moves don't render.** The cursor sits at `left: var(--chart-x)`, which the chart paints; don't put the active point in React state.
- **Test it** like a component ([testing.md](testing.md)): focus the plot, press Right Arrow, read the cell `aria-activedescendant` names, and check the agent can `showPoint`.
