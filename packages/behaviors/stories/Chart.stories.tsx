import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ChartGeometryBuilder,
  cartesianLayout,
  matrixLayout,
  rowsToMatrix,
  rowsToSeries,
} from '@wallarm-org/behaviors';
import {
  ChartAxis,
  ChartCursor,
  ChartEmpty,
  ChartGrid,
  ChartLegend,
  ChartLegendItem,
  ChartLine,
  ChartMarker,
  ChartPlot,
  ChartRects,
  ChartRoot,
  ChartRows,
  ChartSurface,
  ChartTooltip,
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
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const BY_TYPE = DAYS.map((day, i) => ({
  day,
  sqli: 30 + i * 6,
  xss: 18 + ((i * 7) % 11),
  rce: 4 + (i % 3) * 5,
}));
const WEEK = DAYS.flatMap((day, d) =>
  HOURS.map(hour => ({ day, hour, count: Math.round(40 + 35 * Math.sin((hour + d * 5) / 4)) })),
);
const hourLabel = (hour: string | number | Date) => `${String(hour).padStart(2, '0')}:00`;
const stackedLayout: ChartGeometryBuilder = (model, size, rows) =>
  cartesianLayout(model, size, rows, { stacked: true });

/** Focus the chart and press Right Arrow: the tooltip, the cursor and the marker follow, and a screen reader hears "14:00: Attacks 315, Blocked 31". Press Down Arrow for Blocked alone; press Attacks in the legend to hide it. */
export const Basic: StoryFn<typeof meta> = () => {
  const traffic = rowsToSeries(TRAFFIC, {
    x: 'hour',
    formatX: hourLabel,
    series: {
      attacks: { label: 'Attacks', tone: 'blue' },
      blocked: { label: 'Blocked', tone: 'amber' },
    },
  });
  return (
    <ChartRoot
      model={traffic}
      label='Attacks and blocks per hour'
      crossBy='value'
      readout='column'
      data-testid='chart'
    >
      <ChartLegend />
      <ChartPlot layout={cartesianLayout}>
        <ChartSurface>
          <ChartGrid />
          <ChartAxis side='bottom' />
          <ChartAxis side='left' />
          <ChartCursor />
          <ChartLine row='attacks' />
          <ChartLine row='blocked' />
          <ChartMarker />
        </ChartSurface>
      </ChartPlot>
      <ChartTooltip />
    </ChartRoot>
  );
};

/** Hover a segment: only that segment is active. Focus the chart and press Up Arrow to climb the stack, Right Arrow for the next day. Hide XSS in the legend: the stack closes the gap. */
export const StackedColumns: StoryFn<typeof meta> = () => {
  const attacks = rowsToSeries(BY_TYPE, {
    x: 'day',
    series: {
      sqli: { label: 'SQL injection', tone: 'blue' },
      xss: { label: 'XSS', tone: 'amber' },
      rce: { label: 'RCE', tone: 'green' },
    },
  });
  return (
    <ChartRoot
      model={attacks}
      label='Attacks by type per day'
      crossBy='reverse'
      data-testid='stacked-chart'
    >
      <ChartLegend aria-label='Attack types'>
        <ChartLegendItem row='sqli' />
        <ChartLegendItem row='xss' />
        <ChartLegendItem row='rce' />
      </ChartLegend>
      <ChartPlot layout={stackedLayout}>
        <ChartSurface>
          <ChartGrid />
          <ChartAxis side='bottom' />
          <ChartAxis side='left' />
          <ChartRects row='sqli' />
          <ChartRects row='xss' />
          <ChartRects row='rce' />
        </ChartSurface>
      </ChartPlot>
      <ChartTooltip />
    </ChartRoot>
  );
};

/** Not a chart the design system has: `rowsToMatrix` and `matrixLayout`, with a `ChartRects` a row. Focus it: Left and Right move by two hours, Up and Down by a day, Ctrl+End to Friday 22:00. */
export const Heatmap: StoryFn<typeof meta> = () => {
  const week = rowsToMatrix(WEEK, { x: 'hour', y: 'day', value: 'count', formatX: hourLabel });
  return (
    <ChartRoot model={week} label='Attacks by weekday and hour' data-testid='heatmap'>
      <ChartPlot layout={matrixLayout}>
        <ChartSurface>
          <ChartAxis side='bottom' />
          <ChartAxis side='left' />
          <ChartRows>{row => <ChartRects key={row.key} row={row.key} rx={2} />}</ChartRows>
        </ChartSurface>
      </ChartPlot>
      <ChartTooltip />
    </ChartRoot>
  );
};

/** While `loading`, the plot is an image named "Loading" and the empty part shows; with no values, "No data". */
export const Empty: StoryFn<typeof meta> = () => {
  const empty = rowsToSeries<(typeof TRAFFIC)[number]>([], {
    x: 'hour',
    series: { attacks: 'Attacks' },
  });
  return (
    <ChartRoot model={empty} label='Attacks per hour' loading data-testid='empty-chart'>
      <ChartPlot />
      <ChartEmpty>Loading attacks…</ChartEmpty>
    </ChartRoot>
  );
};
