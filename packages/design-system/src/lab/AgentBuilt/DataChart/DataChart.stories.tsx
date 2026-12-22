import { useState } from 'react';
import { CartesianGrid, LineChart, Line as RechartsLine, XAxis, YAxis } from 'recharts';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  bandScale,
  type ChartModel,
  cartesian,
  cellModel,
  cells,
  extent,
  linearScale,
  pointScale,
  seriesModel,
  stack,
  timeScale,
} from '@wallarm-org/behaviors';
import {
  ChartCells,
  ChartPoint,
  ChartRows,
  ChartSeries,
  ChartTooltipItems,
} from '@wallarm-org/behaviors/react';
import {
  DataChart,
  DataChartCursor,
  DataChartEmpty,
  DataChartGrid,
  DataChartLegend,
  DataChartLegendItem,
  DataChartLine,
  DataChartPlot,
  DataChartTooltip,
  DataChartTooltipRow,
  DataChartXAxis,
  RechartsLayout,
  seriesColor,
} from './index';

const meta = {
  title: 'Behaviors/Agent-built/DataChart',
  component: DataChart,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Charts assembled on the `@wallarm-org/behaviors` chart layer and DS tokens: a model (`seriesModel`, `cellModel`), a layout (`cartesian`, `cells`) on dependency-free scales, and the Chart parts for keys, pointer, readout, tooltip, legend and agent. The drawing is plain SVG, or recharts through `RechartsLayout`. One tab stop a chart: arrows walk the points, Up and Down cross series, Escape hides the tooltip; a screen reader hears the active point through `aria-activedescendant`.',
      },
    },
  },
} satisfies Meta<typeof DataChart>;

export default meta;

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const TRAFFIC = HOURS.map(hour => ({
  hour,
  attacks: Math.round(140 + 110 * Math.sin(hour / 4) + (hour === 14 ? 160 : 0)),
  blocked: Math.round(90 + 70 * Math.sin(hour / 4 + 0.5)),
}));
const TRAFFIC_SERIES = [
  { key: 'attacks', label: 'Attacks', value: (d: (typeof TRAFFIC)[number]) => d.attacks },
  { key: 'blocked', label: 'Blocked', value: (d: (typeof TRAFFIC)[number]) => d.blocked },
];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BY_TYPE = DAYS.map((day, i) => ({
  day,
  sqli: 40 + ((i * 13) % 30),
  xss: 22 + ((i * 7) % 17),
  rce: 6 + ((i * 5) % 11),
}));
const TYPES = [
  { key: 'sqli', label: 'SQL injection', value: (d: (typeof BY_TYPE)[number]) => d.sqli },
  { key: 'xss', label: 'XSS', value: (d: (typeof BY_TYPE)[number]) => d.xss },
  { key: 'rce', label: 'RCE', value: (d: (typeof BY_TYPE)[number]) => d.rce },
];
const WEEK = DAYS.flatMap((day, d) =>
  HOURS.map(hour => ({
    day,
    hour,
    count: Math.max(0, Math.round(60 + 50 * Math.sin((hour + d * 3) / 4) - (d > 4 ? 40 : 0))),
  })),
);
const hourLabel = (hour: string | number) => `${String(hour).padStart(2, '0')}:00`;
// Requests by minute with gaps where nothing came in: a time x keeps the gaps' real width.
const START = Date.UTC(2026, 2, 8, 9);
const MINUTES = [0, 4, 9, 11, 12, 13, 20, 26, 27, 41, 44, 45, 46, 52, 59, 60, 73, 80, 88, 90];
const REQUESTS = MINUTES.map((minute, i) => ({
  at: new Date(START + minute * 60_000),
  requests: 30 + ((i * 17) % 40),
}));
const REQUEST_SERIES = [
  { key: 'requests', label: 'Requests', value: (d: (typeof REQUESTS)[number]) => d.requests },
];
const timeLabel = (at: string | number | Date) => new Date(at).toISOString().slice(11, 16);

/** Attacks and blocks per hour: hover or focus the plot, Right Arrow walks the hours and the hover card lists both series; Down Arrow reads Blocked alone. Press a legend item to hide its series. */
export const Line: StoryFn<typeof meta> = () => {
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
    const x = pointScale(m.columns.length, [16, size.width - 16]);
    const values = rows.flatMap(r => m.columns.map((_, c) => m.value(r, c)));
    const y = linearScale(extent(values) ?? [0, 1], [size.height - 20, 0], { zero: true, nice: 4 });
    const ticks = m.columns.flatMap((column, c) =>
      c % 4 ? [] : [{ x: x.center(c), label: column.label }],
    );
    return Object.assign(cartesian(m, { x: x.center, y, visibleRows: rows }), { x, y, ticks });
  };
  return (
    <DataChart
      model={model}
      label='Attacks and blocks per hour'
      crossBy='value'
      readout='column'
      hidden={hidden}
      onHiddenChange={handleHiddenChange}
      positioning={{ placement: 'right-start', gutter: 12 }}
      data-testid='line-chart'
    >
      <DataChartLegend aria-label='Traffic series'>
        <ChartRows all>
          {row => (
            <DataChartLegendItem key={row.key} row={row.key} color={seriesColor(row.index)}>
              {row.label}
            </DataChartLegendItem>
          )}
        </ChartRows>
      </DataChartLegend>
      <DataChartPlot layout={buildLayout}>
        {({ width, height, layout }) => (
          <>
            <svg width={width} height={height} aria-hidden='true'>
              <DataChartGrid y={layout.y} width={width} />
              <DataChartXAxis ticks={layout.ticks} y={height - 4} />
              <ChartRows>
                {row => <DataChartLine key={row.key} row={row} x={layout.x.center} y={layout.y} />}
              </ChartRows>
            </svg>
            <DataChartCursor />
          </>
        )}
      </DataChartPlot>
      <DataChartTooltip>
        <ChartTooltipItems>
          {point => (
            <DataChartTooltipRow
              key={point.pointKey}
              label={`${point.xLabel} · ${point.rowLabel}`}
              value={point.valueText}
              color={seriesColor(point.address.row)}
            />
          )}
        </ChartTooltipItems>
      </DataChartTooltip>
    </DataChart>
  );
};

/** Attacks by type per day as stacked columns: hover a segment, or focus the plot and press Up Arrow to climb a stack. Hide XSS: the stacks close up. */
export const StackedColumns: StoryFn<typeof meta> = () => {
  const model = seriesModel(BY_TYPE, { x: d => d.day, series: TYPES });
  const buildLayout = (
    size: { width: number; height: number },
    m: ChartModel,
    rows: readonly number[],
  ) => {
    const x = bandScale(m.columns.length, [0, size.width], {
      paddingInner: 0.4,
      paddingOuter: 0.2,
    });
    const st = stack(m.rows.length, m.columns.length, m.value, { rows });
    const y = linearScale([st.min, st.max], [size.height - 20, 0], { nice: 4 });
    const ticks = m.columns.map((column, c) => ({ x: x.center(c), label: column.label }));
    const layout = cartesian(m, {
      x: x.center,
      bandwidth: x.bandwidth,
      y,
      stack: st,
      snap: 'point',
      visibleRows: rows,
    });
    return Object.assign(layout, { x, y, st, ticks });
  };
  return (
    <DataChart
      model={model}
      label='Attacks by type per day'
      crossBy='reverse'
      data-testid='column-chart'
    >
      <DataChartLegend aria-label='Attack types'>
        <ChartRows all>
          {row => (
            <DataChartLegendItem key={row.key} row={row.key} color={seriesColor(row.index)}>
              {row.label}
            </DataChartLegendItem>
          )}
        </ChartRows>
      </DataChartLegend>
      <DataChartPlot layout={buildLayout}>
        {({ width, height, layout }) => (
          <svg width={width} height={height} aria-hidden='true'>
            <DataChartGrid y={layout.y} width={width} />
            <DataChartXAxis ticks={layout.ticks} y={height - 4} />
            <ChartRows>
              {row => (
                <ChartSeries key={row.key} row={row.key} asChild>
                  <g
                    fill='currentColor'
                    className={`${seriesColor(row.index)} data-dimmed:opacity-30`}
                  >
                    <ChartCells>
                      {cell => (
                        <ChartPoint
                          key={cell.pointKey}
                          row={row.key}
                          column={cell.address.column}
                          asChild
                        >
                          <rect
                            className='stroke-bg-surface-1 data-active:stroke-text-primary'
                            strokeWidth={1}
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
      </DataChartPlot>
      <DataChartTooltip>
        <ChartTooltipItems>
          {point => (
            <DataChartTooltipRow
              key={point.pointKey}
              label={`${point.xLabel} · ${point.rowLabel}`}
              value={point.valueText}
              color={seriesColor(point.address.row)}
            />
          )}
        </ChartTooltipItems>
      </DataChartTooltip>
    </DataChart>
  );
};

/** A chart the DS doesn't have: attacks by weekday and hour. Arrows move by an hour and a day, Ctrl+End to Sunday 23:00; the hover card names the cell. */
export const Heatmap: StoryFn<typeof meta> = () => {
  const model = cellModel(WEEK, {
    x: c => c.hour,
    y: c => c.day,
    value: c => c.count,
    formatX: hourLabel,
  });
  const shade = linearScale(extent(WEEK.map(c => c.count)) ?? [0, 1], [0.08, 1]);
  const buildLayout = (
    size: { width: number; height: number },
    m: ChartModel,
    rows: readonly number[],
  ) => {
    const x = bandScale(m.columns.length, [32, size.width], { paddingInner: 0.12 });
    const y = bandScale(rows.length, [0, size.height], { paddingInner: 0.12 });
    return Object.assign(cells(m, { x, y, visibleRows: rows }), { x, y });
  };
  return (
    <DataChart model={model} label='Attacks by weekday and hour' data-testid='heatmap'>
      <DataChartPlot className='h-200' layout={buildLayout}>
        {({ width, height, layout }) => (
          <svg width={width} height={height} aria-hidden='true'>
            <ChartRows>
              {row => (
                <ChartSeries key={row.key} row={row.key} asChild>
                  <g>
                    <text
                      x={0}
                      y={layout.y(row.position) + layout.y.bandwidth / 2 + 4}
                      className='fill-text-secondary text-xs'
                    >
                      {row.label}
                    </text>
                    <ChartCells>
                      {cell => (
                        <ChartPoint
                          key={cell.pointKey}
                          row={row.key}
                          column={cell.address.column}
                          asChild
                        >
                          <rect
                            rx={2}
                            className='fill-blue-500 data-active:stroke-text-primary'
                            strokeWidth={2}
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
      </DataChartPlot>
      <DataChartTooltip>
        <ChartTooltipItems>
          {point => (
            <DataChartTooltipRow
              key={point.pointKey}
              label={`${point.rowLabel} ${point.xLabel}`}
              value={point.valueText}
              color='text-blue-500'
            />
          )}
        </ChartTooltipItems>
      </DataChartTooltip>
    </DataChart>
  );
};

/** Requests by minute with gaps: `timeScale` over `column.raw` keeps each gap its real width, and `timeTicks` puts the axis on round quarter hours. Right Arrow skips the gaps. */
export const TimeSeries: StoryFn<typeof meta> = () => {
  const model = seriesModel(REQUESTS, { x: d => d.at, formatX: timeLabel, series: REQUEST_SERIES });
  const buildLayout = (
    size: { width: number; height: number },
    m: ChartModel,
    rows: readonly number[],
  ) => {
    const first = m.columns[0]?.raw ?? 0;
    const last = m.columns.at(-1)?.raw ?? 0;
    const time = timeScale([Number(first), Number(last)], [16, size.width - 16], { utc: true });
    const x = (column: number) => time(Number(m.columns[column]?.raw));
    const values = rows.flatMap(r => m.columns.map((_, c) => m.value(r, c)));
    const y = linearScale(extent(values) ?? [0, 1], [size.height - 20, 0], { zero: true, nice: 4 });
    const ticks = time.ticks(6).map(t => ({ x: time(t), label: timeLabel(t) }));
    return Object.assign(cartesian(m, { x, y, visibleRows: rows }), { x, y, ticks });
  };
  return (
    <DataChart model={model} label='Requests by minute' data-testid='time-chart'>
      <DataChartPlot layout={buildLayout}>
        {({ width, height, layout }) => (
          <>
            <svg width={width} height={height} aria-hidden='true'>
              <DataChartGrid y={layout.y} width={width} />
              <DataChartXAxis ticks={layout.ticks} y={height - 4} />
              <ChartRows>
                {row => (
                  <DataChartLine key={row.key} row={row} x={layout.x} y={layout.y} curve='linear' />
                )}
              </ChartRows>
            </svg>
            <DataChartCursor />
          </>
        )}
      </DataChartPlot>
      <DataChartTooltip>
        <ChartTooltipItems>
          {point => (
            <DataChartTooltipRow
              key={point.pointKey}
              label={`${point.xLabel} · ${point.rowLabel}`}
              value={point.valueText}
              color={seriesColor(point.address.row)}
            />
          )}
        </ChartTooltipItems>
      </DataChartTooltip>
    </DataChart>
  );
};

/** The same keys, hover card, legend and agent over a recharts LineChart: `RechartsLayout` reads recharts' own scales, so nothing is drawn twice and nothing drifts. Recharts' tooltip and keyboard layer are off. */
export const Recharts: StoryFn<typeof meta> = () => {
  const [hidden, setHidden] = useState<string[]>([]);
  const model = seriesModel(TRAFFIC, {
    x: d => d.hour,
    formatX: hourLabel,
    series: TRAFFIC_SERIES,
  });
  const handleHiddenChange = (next: string[]) => setHidden(next);
  return (
    <DataChart
      model={model}
      label='Attacks and blocks per hour, drawn by recharts'
      crossBy='value'
      hidden={hidden}
      onHiddenChange={handleHiddenChange}
      data-testid='recharts-chart'
    >
      <DataChartLegend aria-label='Recharts series'>
        <ChartRows all>
          {row => (
            <DataChartLegendItem key={row.key} row={row.key} color={seriesColor(row.index)}>
              {row.label}
            </DataChartLegendItem>
          )}
        </ChartRows>
      </DataChartLegend>
      <DataChartPlot>
        {({ width, height }) => (
          <>
            {/* Recharts' svg is a picture: the plot's readout speaks for it. */}
            <div aria-hidden='true' className='absolute inset-0'>
              <LineChart width={width} height={height} data={TRAFFIC} accessibilityLayer={false}>
                <CartesianGrid vertical={false} className='[&_line]:stroke-border-primary-light' />
                <XAxis dataKey='hour' tickFormatter={hourLabel} tick={{ fontSize: 10 }} />
                <YAxis width={40} tick={{ fontSize: 10 }} />
                {TRAFFIC_SERIES.map((series, i) => (
                  <RechartsLine
                    key={series.key}
                    dataKey={series.key}
                    hide={hidden.includes(series.key)}
                    type='monotone'
                    dot={false}
                    activeDot={false}
                    isAnimationActive={false}
                    stroke='currentColor'
                    strokeWidth={2}
                    className={seriesColor(i)}
                  />
                ))}
                <RechartsLayout />
              </LineChart>
            </div>
            <DataChartCursor />
          </>
        )}
      </DataChartPlot>
      <DataChartTooltip>
        <ChartTooltipItems>
          {point => (
            <DataChartTooltipRow
              key={point.pointKey}
              label={`${point.xLabel} · ${point.rowLabel}`}
              value={point.valueText}
              color={seriesColor(point.address.row)}
            />
          )}
        </ChartTooltipItems>
      </DataChartTooltip>
    </DataChart>
  );
};

/** While loading, the plot is an image named "Loading" and the empty state shows. */
export const Loading: StoryFn<typeof meta> = () => {
  const model = seriesModel([] as typeof TRAFFIC, { x: d => d.hour, series: TRAFFIC_SERIES });
  return (
    <DataChart model={model} label='Attacks per hour' loading data-testid='loading-chart'>
      <DataChartPlot className='h-0' />
      <DataChartEmpty>Loading attacks…</DataChartEmpty>
    </DataChart>
  );
};
