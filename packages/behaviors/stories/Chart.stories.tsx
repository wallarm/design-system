import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  bandScale,
  type ChartModel,
  cartesian,
  cellModel,
  cells,
  extent,
  linearScale,
  linePath,
  pointScale,
  seriesModel,
  stack,
} from '@wallarm-org/behaviors';
import {
  ChartCells,
  ChartCursor,
  ChartEmpty,
  ChartLegend,
  ChartLegendItem,
  ChartPlot,
  ChartPoint,
  ChartRoot,
  ChartRows,
  ChartSeries,
  ChartTooltip,
  ChartTooltipItems,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors/Primitives/Chart',
  component: ChartRoot,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ChartRoot>;

export default meta;

const HOURS = Array.from({ length: 12 }, (_, i) => i * 2);
const TRAFFIC = HOURS.map(hour => ({
  hour,
  attacks: Math.round(120 + 90 * Math.sin(hour / 3) + (hour === 14 ? 140 : 0)),
  blocked: Math.round(80 + 60 * Math.sin(hour / 3 + 0.4)),
}));
const TRAFFIC_SERIES = [
  { key: 'attacks', label: 'Attacks', value: (d: (typeof TRAFFIC)[number]) => d.attacks },
  { key: 'blocked', label: 'Blocked', value: (d: (typeof TRAFFIC)[number]) => d.blocked },
];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const BY_TYPE = DAYS.map((day, i) => ({
  day,
  sqli: 30 + i * 6,
  xss: 18 + ((i * 7) % 11),
  rce: 4 + (i % 3) * 5,
}));
const TYPES = [
  { key: 'sqli', label: 'SQL injection', value: (d: (typeof BY_TYPE)[number]) => d.sqli },
  { key: 'xss', label: 'XSS', value: (d: (typeof BY_TYPE)[number]) => d.xss },
  { key: 'rce', label: 'RCE', value: (d: (typeof BY_TYPE)[number]) => d.rce },
];
const WEEK = DAYS.flatMap((day, d) =>
  HOURS.map(hour => ({ day, hour, count: Math.round(40 + 35 * Math.sin((hour + d * 5) / 4)) })),
);
const hourLabel = (hour: string | number) => `${String(hour).padStart(2, '0')}:00`;

/** Focus the chart and press Right Arrow: the tooltip and the cursor follow, and a screen reader hears "14:00: Attacks 315, Blocked 31". Press Down Arrow for Blocked alone; press Attacks in the legend to hide it. */
export const Basic: StoryFn<typeof meta> = () => {
  const [hidden, setHidden] = useState<string[]>([]);
  const model = seriesModel(TRAFFIC, {
    x: d => d.hour,
    formatX: hourLabel,
    series: TRAFFIC_SERIES,
  });

  const handleHiddenChange = (next: string[]) => setHidden(next);
  const buildLayout = (
    size: { width: number; height: number },
    m: ChartModel,
    rows: readonly number[],
  ) => {
    const x = pointScale(m.columns.length, [0, size.width]);
    const values = rows.flatMap(r => m.columns.map((_, c) => m.value(r, c)));
    const y = linearScale(extent(values) ?? [0, 1], [size.height, 0], { zero: true, nice: 4 });
    return Object.assign(cartesian(m, { x: x.center, y, visibleRows: rows }), { x, y });
  };

  return (
    <ChartRoot
      model={model}
      label='Attacks and blocks per hour'
      crossBy='value'
      readout='column'
      hidden={hidden}
      onHiddenChange={handleHiddenChange}
      data-testid='chart'
    >
      <ChartLegend aria-label='Traffic series'>
        <ChartRows all>
          {row => (
            <ChartLegendItem key={row.key} row={row.key}>
              {row.label}
            </ChartLegendItem>
          )}
        </ChartRows>
      </ChartLegend>
      <ChartPlot layout={buildLayout}>
        {({ width, height, layout }) => (
          <>
            <svg width={width} height={height} aria-hidden='true'>
              {layout.y.ticks(4).map(tick => (
                <line
                  key={tick}
                  x1={0}
                  x2={width}
                  y1={layout.y(tick)}
                  y2={layout.y(tick)}
                  stroke='currentColor'
                  opacity={0.12}
                />
              ))}
              <ChartRows>
                {row => (
                  <ChartSeries key={row.key} row={row.key} asChild>
                    <path
                      fill='none'
                      stroke='currentColor'
                      strokeWidth={2}
                      d={linePath(
                        model.columns.map((_, c) => {
                          const v = model.value(row.index, c);
                          return v === null ? null : [layout.x.center(c), layout.y(v)];
                        }),
                        { curve: 'monotoneX' },
                      )}
                    />
                  </ChartSeries>
                )}
              </ChartRows>
            </svg>
            <ChartCursor />
          </>
        )}
      </ChartPlot>
      <ChartTooltip>
        <ChartTooltipItems>
          {point => (
            <p key={point.pointKey}>
              {point.xLabel} · {point.rowLabel}: {point.valueText}
            </p>
          )}
        </ChartTooltipItems>
      </ChartTooltip>
    </ChartRoot>
  );
};

/** Hover a segment: only that segment is active. Focus the chart and press Up Arrow to climb the stack, Right Arrow for the next day. Hide XSS in the legend: the stack closes the gap. */
export const StackedColumns: StoryFn<typeof meta> = () => {
  const model = seriesModel(BY_TYPE, { x: d => d.day, series: TYPES });
  const buildLayout = (
    size: { width: number; height: number },
    m: ChartModel,
    rows: readonly number[],
  ) => {
    const x = bandScale(m.columns.length, [0, size.width], {
      paddingInner: 0.3,
      paddingOuter: 0.15,
    });
    const st = stack(m.rows.length, m.columns.length, m.value, { rows });
    const y = linearScale([st.min, st.max], [size.height, 0], { nice: 4 });
    const layout = cartesian(m, {
      x: x.center,
      bandwidth: x.bandwidth,
      y,
      stack: st,
      snap: 'point',
      visibleRows: rows,
    });
    return Object.assign(layout, { x, y, st });
  };

  return (
    <ChartRoot
      model={model}
      label='Attacks by type per day'
      crossBy='reverse'
      data-testid='stacked-chart'
    >
      <ChartLegend aria-label='Attack types'>
        <ChartRows all>
          {row => (
            <ChartLegendItem key={row.key} row={row.key}>
              {row.label}
            </ChartLegendItem>
          )}
        </ChartRows>
      </ChartLegend>
      <ChartPlot layout={buildLayout}>
        {({ width, height, layout }) => (
          <svg width={width} height={height} aria-hidden='true'>
            <ChartRows>
              {row => (
                <ChartSeries key={row.key} row={row.key} asChild>
                  <g fill='currentColor'>
                    <ChartCells>
                      {cell => (
                        <ChartPoint
                          key={cell.pointKey}
                          row={row.key}
                          column={cell.address.column}
                          asChild
                        >
                          <rect
                            x={layout.x(cell.address.column)}
                            width={layout.x.bandwidth}
                            y={layout.y(layout.st.hi(row.index, cell.address.column))}
                            height={
                              layout.y(layout.st.lo(row.index, cell.address.column)) -
                              layout.y(layout.st.hi(row.index, cell.address.column))
                            }
                          />
                        </ChartPoint>
                      )}
                    </ChartCells>
                  </g>
                </ChartSeries>
              )}
            </ChartRows>
          </svg>
        )}
      </ChartPlot>
      <ChartTooltip>
        <ChartTooltipItems>
          {point => (
            <p key={point.pointKey}>
              {point.xLabel} · {point.rowLabel}: {point.valueText}
            </p>
          )}
        </ChartTooltipItems>
      </ChartTooltip>
    </ChartRoot>
  );
};

/** Not a chart the design system has: a model of cells and the `cells` layout. Focus it: Left and Right move by two hours, Up and Down by a day, Ctrl+End to Friday 22:00. */
export const Heatmap: StoryFn<typeof meta> = () => {
  const model = cellModel(WEEK, {
    x: c => c.hour,
    y: c => c.day,
    value: c => c.count,
    formatX: hourLabel,
  });
  const range = extent(WEEK.map(c => c.count)) ?? [0, 1];
  const shade = linearScale(range, [0.15, 1]);
  const buildLayout = (
    size: { width: number; height: number },
    m: ChartModel,
    rows: readonly number[],
  ) => {
    const x = bandScale(m.columns.length, [0, size.width], { paddingInner: 0.1 });
    const y = bandScale(rows.length, [0, size.height], { paddingInner: 0.1 });
    return Object.assign(cells(m, { x, y, visibleRows: rows }), { x, y });
  };

  return (
    <ChartRoot model={model} label='Attacks by weekday and hour' data-testid='heatmap'>
      <ChartPlot layout={buildLayout}>
        {({ width, height, layout }) => (
          <svg width={width} height={height} aria-hidden='true' fill='currentColor'>
            <ChartRows>
              {row => (
                <ChartSeries key={row.key} row={row.key} asChild>
                  <g>
                    <ChartCells>
                      {cell => (
                        <ChartPoint
                          key={cell.pointKey}
                          row={row.key}
                          column={cell.address.column}
                          asChild
                        >
                          <rect
                            x={layout.x(cell.address.column)}
                            y={layout.y(row.position)}
                            width={layout.x.bandwidth}
                            height={layout.y.bandwidth}
                            fillOpacity={cell.value === null ? 0 : shade(cell.value)}
                          />
                        </ChartPoint>
                      )}
                    </ChartCells>
                  </g>
                </ChartSeries>
              )}
            </ChartRows>
          </svg>
        )}
      </ChartPlot>
      <ChartTooltip>
        <ChartTooltipItems>
          {point => (
            <p key={point.pointKey}>
              {point.rowLabel} {point.xLabel}: {point.valueText}
            </p>
          )}
        </ChartTooltipItems>
      </ChartTooltip>
    </ChartRoot>
  );
};

/** While `loading`, the plot is an image named "Loading" and the empty part shows; with no values, "No data". */
export const Empty: StoryFn<typeof meta> = () => {
  const model = seriesModel([] as typeof TRAFFIC, { x: d => d.hour, series: TRAFFIC_SERIES });

  return (
    <ChartRoot model={model} label='Attacks per hour' loading data-testid='empty-chart'>
      <ChartPlot />
      <ChartEmpty>Loading attacks…</ChartEmpty>
    </ChartRoot>
  );
};
