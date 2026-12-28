import { bucketByTime, pivotSeries, rowsToMatrix, rowsToSeries } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  DataChart,
  DataChartArea,
  DataChartBars,
  DataChartCells,
  DataChartCursor,
  DataChartEmpty,
  DataChartGrid,
  DataChartLegend,
  DataChartLine,
  DataChartMarker,
  DataChartPlot,
  DataChartTooltip,
  DataChartXAxis,
  DataChartYAxis,
} from './index';

const meta = {
  title: 'Behaviors/Agent-built/DataChart',
  component: DataChart,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Charts assembled on the `@wallarm-org/behaviors` chart layer and DS recipes, in three layers: a data utility turns raw rows into a model (`rowsToSeries`, `pivotSeries`, `bucketByTime`, `rowsToMatrix`), a layout turns it into geometry (`cartesianLayout`, `matrixLayout`: scales, stacks, ticks, gutters), and the `DataChart` parts draw it and add the keys, pointer, readout, tooltip, legend and agent. A chart is one utility call and parts, nothing else. One tab stop a chart: arrows walk the points, Up and Down cross series, Escape hides the tooltip; a screen reader hears the active point through `aria-activedescendant`.',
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
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BY_TYPE = DAYS.map((day, i) => ({
  day,
  sqli: 40 + ((i * 13) % 30),
  xss: 22 + ((i * 7) % 17),
  rce: 6 + ((i * 5) % 11),
}));
const WEEK = DAYS.flatMap((day, d) =>
  HOURS.map(hour => ({
    day,
    hour,
    count: Math.max(0, Math.round(60 + 50 * Math.sin((hour + d * 3) / 4) - (d > 4 ? 40 : 0))),
  })),
);
// Requests as they came in over 90 minutes, one row each, none from 09:40 to 09:50.
const START = Date.UTC(2026, 2, 8, 9);
const REQUEST_LOG = Array.from({ length: 90 }, (_, minute) => minute)
  .filter(minute => minute < 40 || minute >= 50)
  .flatMap(minute =>
    Array.from({ length: Math.round(3 + 2.5 * Math.sin(minute / 6)) }, (_, i) => ({
      at: new Date(START + minute * 60_000 + i * 9_000),
      path: i % 2 ? '/api/login' : '/api/search',
    })),
  );
// Attacks as they were detected, one row each: counted by day and type.
const TYPES = ['sqli', 'xss', 'rce', 'ssrf', 'xxe', 'lfi'];
const ATTACK_LOG = DAYS.flatMap((day, d) =>
  TYPES.flatMap((type, t) =>
    Array.from({ length: Math.max(1, 24 - t * 4 + ((d * (t + 3)) % 7)) }, () => ({ day, type })),
  ),
);
const hourLabel = (hour: string | number | Date) => `${String(hour).padStart(2, '0')}:00`;

/** Attacks and blocks per hour: hover or focus the plot, Right Arrow walks the hours and the hover card lists both series; Down Arrow reads Blocked alone. Press a legend item to hide its series. */
export const Line: StoryFn<typeof meta> = () => {
  const traffic = rowsToSeries(TRAFFIC, {
    x: 'hour',
    formatX: hourLabel,
    series: { attacks: 'Attacks', blocked: { label: 'Blocked', tone: 'green' } },
  });
  return (
    <DataChart data={traffic} label='Attacks and blocks per hour' data-testid='line-chart'>
      <DataChartLegend />
      <DataChartPlot>
        <DataChartGrid />
        <DataChartXAxis />
        <DataChartYAxis />
        <DataChartCursor />
        <DataChartLine />
        <DataChartMarker />
      </DataChartPlot>
      <DataChartTooltip />
    </DataChart>
  );
};

/** Attacks by type per day as stacked columns: hover a segment, or focus the plot and press Up Arrow to climb a stack. Hide XSS: the stacks close up. */
export const StackedColumns: StoryFn<typeof meta> = () => {
  const attacks = rowsToSeries(BY_TYPE, {
    x: 'day',
    series: { sqli: 'SQL injection', xss: 'XSS', rce: 'RCE' },
  });
  return (
    <DataChart data={attacks} label='Attacks by type per day' stacked data-testid='column-chart'>
      <DataChartLegend />
      <DataChartPlot>
        <DataChartGrid />
        <DataChartXAxis />
        <DataChartYAxis />
        <DataChartBars />
      </DataChartPlot>
      <DataChartTooltip />
    </DataChart>
  );
};

/** A chart the DS doesn't have: attacks by weekday and hour. Arrows move by an hour and a day, Ctrl+End to Sunday 23:00; the hover card names the cell. */
export const Heatmap: StoryFn<typeof meta> = () => {
  const week = rowsToMatrix(WEEK, {
    x: 'hour',
    y: 'day',
    value: 'count',
    formatX: hourLabel,
    valueLabel: 'Attacks',
  });
  return (
    <DataChart data={week} label='Attacks by weekday and hour' data-testid='heatmap'>
      <DataChartPlot className='h-200'>
        <DataChartXAxis />
        <DataChartYAxis />
        <DataChartCells />
      </DataChartPlot>
      <DataChartTooltip />
    </DataChart>
  );
};

/** Requests from a raw log, counted per 5 minutes by `bucketByTime`: quiet buckets read 0, and the time axis ticks on round quarter hours. */
export const TimeSeries: StoryFn<typeof meta> = () => {
  const requests = bucketByTime(REQUEST_LOG, {
    at: 'at',
    every: '5 minutes',
    label: 'Requests',
    utc: true,
  });
  return (
    <DataChart data={requests} label='Requests per 5 minutes' data-testid='time-chart'>
      <DataChartPlot>
        <DataChartGrid />
        <DataChartXAxis />
        <DataChartYAxis />
        <DataChartCursor />
        <DataChartArea />
        <DataChartLine />
        <DataChartMarker />
      </DataChartPlot>
      <DataChartTooltip />
    </DataChart>
  );
};

/** Attacks as bars and blocks as a line on the same hours: the band x lays both on the column centers. */
export const Mixed: StoryFn<typeof meta> = () => {
  const traffic = rowsToSeries(TRAFFIC, {
    x: 'hour',
    formatX: hourLabel,
    series: { attacks: 'Attacks', blocked: { label: 'Blocked', tone: 'green' } },
  });
  return (
    <DataChart data={traffic} label='Attacks and blocks per hour' data-testid='mixed-chart'>
      <DataChartLegend />
      <DataChartPlot>
        <DataChartGrid />
        <DataChartXAxis />
        <DataChartYAxis />
        <DataChartBars series='attacks' />
        <DataChartLine series='blocked' />
      </DataChartPlot>
      <DataChartTooltip />
    </DataChart>
  );
};

/** The top 3 attack types per day from a raw log: `pivotSeries` counts them and folds the rest into a gray "Other". */
export const TopTypes: StoryFn<typeof meta> = () => {
  const byType = pivotSeries(ATTACK_LOG, {
    x: 'day',
    by: 'type',
    top: 3,
  });
  return (
    <DataChart data={byType} label='Top attack types per day' stacked data-testid='top-types'>
      <DataChartLegend />
      <DataChartPlot>
        <DataChartGrid />
        <DataChartXAxis />
        <DataChartYAxis />
        <DataChartBars />
      </DataChartPlot>
      <DataChartTooltip />
    </DataChart>
  );
};

/** While loading, the plot is an image named "Loading" and the empty state shows. */
export const Loading: StoryFn<typeof meta> = () => {
  const noRows: typeof TRAFFIC = [];
  const empty = rowsToSeries(noRows, { x: 'hour', series: ['attacks'] });
  return (
    <DataChart data={empty} label='Attacks per hour' loading data-testid='loading-chart'>
      <DataChartPlot />
      <DataChartEmpty>Loading attacks…</DataChartEmpty>
    </DataChart>
  );
};
