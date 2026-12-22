import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { FilterX, RefreshCcw, ZoomOut } from '../../icons';
import { formatFullNumber } from '../../utils/abbreviateNumber';
import { Button } from '../Button';
import { Chart } from '../Chart/Chart';
import { ChartActions } from '../Chart/ChartActions';
import { ChartHeader } from '../Chart/ChartHeader';
import { ChartTitle } from '../Chart/ChartTitle';
import { useChartTimeFormatters } from '../Chart/hooks/useChartTimeFormatters';
import { MetricDelta } from '../Metric/MetricDelta';
import { MetricHeader } from '../Metric/MetricHeader';
import { MetricValue } from '../Metric/MetricValue';
import { Skeleton } from '../Skeleton';
import { HStack } from '../Stack';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { formatRange } from './lib/formatRange';
import {
  customColorSeries,
  dailyData60,
  dashedSeries,
  dataWithErrorGaps,
  EARLY_END,
  EARLY_START,
  hourlyData24,
  hourlyData1000,
  hourlyDataA,
  hourlyDataB,
  multiSeries,
  SPIKE_BUCKET_MS,
  SPIKE_END,
  SPIKE_START,
  singlePointData,
  singleSeries,
  spikeData,
  spikeSeries,
  unitsByKey,
} from './lib/sampleData';
import { LineChart } from './LineChart';
import { LineChartBody } from './LineChartBody';
import type { LineChartZoomRange } from './LineChartContext';
import { LineChartEmpty } from './LineChartEmpty';
import { LineChartGrid } from './LineChartGrid';
import { LineChartHoverPopover } from './LineChartHoverPopover';
import { LineChartHoverPopoverDot } from './LineChartHoverPopoverDot';
import { LineChartHoverPopoverRow } from './LineChartHoverPopoverRow';
import { LineChartHoverPopoverTimestamp } from './LineChartHoverPopoverTimestamp';
import { LineChartLegend } from './LineChartLegend';
import { LineChartLegendItem } from './LineChartLegendItem';
import { LineChartLine } from './LineChartLine';
import { LineChartRange } from './LineChartRange';
import { LineChartTooltip } from './LineChartTooltip';
import { LineChartXAxis } from './LineChartXAxis';
import { LineChartYAxis } from './LineChartYAxis';
import { LineChartZoomBrush } from './LineChartZoomBrush';

const formatYTick = (value: unknown) => formatFullNumber(Number(value));

const DESCRIPTION = [
  "A time series in the family's card — request volume, error rate, latency, anything where the X axis reads left to right; reach for `BarList` for a top-N comparison and `PieChart` for a share of a total.",
  'Every part is an opt-in child, so a bare sparkline and a fully instrumented panel are the same component with different children, and hover, filtering and zoom all travel through one context.',
].join(' ');

const meta = {
  title: 'Charts/LineChart',
  component: LineChart,
  subcomponents: {
    LineChartBody,
    LineChartGrid,
    LineChartXAxis,
    LineChartYAxis,
    LineChartLine,
    LineChartRange,
    LineChartTooltip,
    LineChartHoverPopover,
    LineChartHoverPopoverTimestamp,
    LineChartHoverPopoverRow,
    LineChartHoverPopoverDot,
    LineChartLegend,
    LineChartLegendItem,
    LineChartZoomBrush,
    LineChartEmpty,
  },
  parameters: {
    layout: 'padded',
    docs: { description: { component: DESCRIPTION } },
  },
  tags: ['autodocs'],
} satisfies Meta<typeof LineChart>;

export default meta;

/**
 * One series with the full chrome — grid, both axes, and a tooltip that follows the pointer
 * along the line.
 */
export const Default: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='w-560'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Requests per hour</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={singleSeries} xKey='timestamp'>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            <LineChartLine seriesKey='requests' curve='linear' />
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * Three series with a legend composed from `LineChartLegendItem` rows. The dot in each row is
 * the same one the tooltip uses, so the colours cannot drift apart.
 */
export const DefaultMulti: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='w-560'>
      <Chart data-testid='chart'>
        <ChartHeader>
          <ChartTitle>Traffic, errors, and latency</ChartTitle>
        </ChartHeader>
        <LineChart
          data-testid='line-chart'
          data={hourlyData24}
          series={multiSeries}
          xKey='timestamp'
        >
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * The metric variant: the shared `Metric` bricks sit to the left of the legend in a row of
 * their own between the header and the plot. Pure composition — the chart is untouched and the
 * card simply grows by that row.
 */
export const WithMetric: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='w-800'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Requests per hour</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
          <div className='flex items-center justify-between pr-8'>
            <MetricHeader className='px-16'>
              <MetricValue>{2903}</MetricValue>
              <MetricDelta value={10} trend='up' sentiment='negative' />
            </MetricHeader>
            <LineChartLegend>
              {multiSeries.map(s => (
                <LineChartLegendItem key={s.key} seriesKey={s.key}>
                  <LineChartHoverPopoverDot color={s.color} />
                  <span className='font-mono text-xs text-text-primary'>{s.label}</span>
                </LineChartLegendItem>
              ))}
            </LineChartLegend>
          </div>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * Straight joins tell the truth about where the samples are; `monotone` smooths between them
 * and reads better for a rate. Mix the two only when the series mean genuinely different
 * things.
 */
export const Curves: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='grid w-1120 grid-cols-2 gap-16'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Linear interpolation</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} curve='linear' />
            ))}
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>

      <Chart>
        <ChartHeader>
          <ChartTitle>Mixed curves — monotone vs linear</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            <LineChartLine seriesKey='requests' curve='monotone' />
            <LineChartLine seriesKey='errors' curve='linear' />
            <LineChartLine seriesKey='latency' curve='linear' />
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * `shadow` fills under a line with its colour, fading to transparent at the plot bottom — the
 * `MetricSparkline` look on a full chart. It follows the line's `curve` and adds nothing to the
 * tooltip or legend; keep it to one or two series so the fills don't muddy each other.
 */
export const Shadow: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='grid w-1120 grid-cols-2 gap-16'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Monotone with shadow</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            <LineChartLine seriesKey='requests' shadow />
            <LineChartLine seriesKey='errors' />
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>

      <Chart>
        <ChartHeader>
          <ChartTitle>Linear with shadow</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            <LineChartLine seriesKey='requests' curve='linear' shadow />
            <LineChartLine seriesKey='errors' curve='linear' shadow />
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * A dashed series against a solid one — the way to separate a threshold or a projection from
 * measured data — and a CSS colour string for a series whose colour is decided elsewhere.
 */
export const LineStyling: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='grid w-1120 grid-cols-2 gap-16'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Solid + dashed series</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={dashedSeries} xKey='timestamp'>
          <LineChartLegend>
            {dashedSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {dashedSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>

      <Chart>
        <ChartHeader>
          <ChartTitle>Custom palette via CSS color string</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={customColorSeries} xKey='timestamp'>
          <LineChartLegend>
            {customColorSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {customColorSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * The three shapes that break naive charts: a sparkline with no chrome at all, a single data
 * point, and a series with null gaps, which has to break the line rather than bridge it.
 */
export const EdgeCases: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='grid w-1120 grid-cols-2 gap-16'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Sparkline — no chrome</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={singleSeries} xKey='timestamp'>
          <LineChartBody>
            <LineChartLine seriesKey='requests' />
          </LineChartBody>
        </LineChart>
      </Chart>

      <Chart>
        <ChartHeader>
          <ChartTitle>Single data point</ChartTitle>
        </ChartHeader>
        <LineChart data={singlePointData} series={singleSeries} xKey='timestamp'>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} />
            <LineChartYAxis tickFormatter={formatYTick} />
            <LineChartLine seriesKey='requests' />
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>

      <Chart>
        <ChartHeader>
          <ChartTitle>Series with null gaps</ChartTitle>
        </ChartHeader>
        <LineChart data={dataWithErrorGaps} series={multiSeries} xKey='timestamp'>
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * Composing the hover popover yourself, a `LineChartHoverPopoverRow` per series, for when a
 * value needs its unit rather than the default name-and-number.
 */
export const CustomTooltip: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='w-560'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Custom tooltip with units</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip>
              {({ rows, xValue }) => (
                <LineChartHoverPopover>
                  <LineChartHoverPopoverTimestamp>
                    {formatHourWithTimezone(xValue)}
                  </LineChartHoverPopoverTimestamp>
                  {rows.map(({ series: s, value: raw }) => {
                    const value = typeof raw === 'number' ? raw : 0;
                    const unit = unitsByKey[s.key] ?? '';
                    return (
                      <LineChartHoverPopoverRow
                        key={s.key}
                        series={s}
                        value={value}
                        formatValue={v =>
                          `${typeof v === 'number' ? formatFullNumber(v) : String(v ?? '')}${unit}`
                        }
                      />
                    );
                  })}
                </LineChartHoverPopover>
              )}
            </LineChartTooltip>
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * Legend placement is structural rather than a prop: JSX order picks top or bottom, and
 * wrapping the body and the legend in an `HStack` picks left or right, where a vertical
 * orientation stacks its rows.
 */
export const LegendPlacements: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='grid w-1120 grid-cols-2 gap-16'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Top — JSX order</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>

      <Chart>
        <ChartHeader>
          <ChartTitle>Bottom — JSX order</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
        </LineChart>
      </Chart>

      <Chart>
        <ChartHeader>
          <ChartTitle>Left — wrapped in HStack</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
          <HStack flexGrow gap={12} align='stretch'>
            <LineChartLegend orientation='vertical'>
              {multiSeries.map(s => (
                <LineChartLegendItem key={s.key} seriesKey={s.key}>
                  <LineChartHoverPopoverDot color={s.color} />
                  <span className='font-mono text-xs text-text-primary'>{s.label}</span>
                </LineChartLegendItem>
              ))}
            </LineChartLegend>
            <LineChartBody>
              <LineChartGrid />
              <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
              <LineChartYAxis tickFormatter={formatYTick} />
              {multiSeries.map(s => (
                <LineChartLine key={s.key} seriesKey={s.key} />
              ))}
              <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
            </LineChartBody>
          </HStack>
        </LineChart>
      </Chart>

      <Chart>
        <ChartHeader>
          <ChartTitle>Right — wrapped in HStack</ChartTitle>
        </ChartHeader>
        <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
          <HStack flexGrow gap={12} align='stretch'>
            <LineChartBody>
              <LineChartGrid />
              <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
              <LineChartYAxis tickFormatter={formatYTick} />
              {multiSeries.map(s => (
                <LineChartLine key={s.key} seriesKey={s.key} />
              ))}
              <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
            </LineChartBody>
            <LineChartLegend orientation='vertical'>
              {multiSeries.map(s => (
                <LineChartLegendItem key={s.key} seriesKey={s.key}>
                  <LineChartHoverPopoverDot color={s.color} />
                  <span className='font-mono text-xs text-text-primary'>{s.label}</span>
                </LineChartLegendItem>
              ))}
            </LineChartLegend>
          </HStack>
        </LineChart>
      </Chart>
    </div>
  );
};

LegendPlacements.parameters = {
  layout: 'padded',
};

/**
 * Clicking a legend row isolates that series and clicking another adds it back, with the
 * header's clear control appearing while anything is hidden.
 */
export const Filterable: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  const [hidden, setHidden] = useState<string[]>([]);
  // First click on a fully-visible chart isolates the clicked series (hides
  // every other one); after that, clicks toggle individual series in and out.
  const toggle = (key: string) => {
    setHidden(prev => {
      if (prev.length === 0) return multiSeries.filter(s => s.key !== key).map(s => s.key);
      if (prev.includes(key)) return prev.filter(k => k !== key);
      return [...prev, key];
    });
  };
  const filtered = hidden.length > 0;

  return (
    <div className='w-560'>
      <Chart data-testid='chart'>
        <ChartHeader>
          <ChartTitle>Click a row to isolate, click another to add</ChartTitle>
          <ChartActions alwaysVisible={filtered}>
            {filtered && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant='ghost'
                    color='neutral'
                    size='small'
                    aria-label='Clear filter'
                    onClick={() => setHidden([])}
                  >
                    <FilterX />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Remove filter</TooltipContent>
              </Tooltip>
            )}
          </ChartActions>
        </ChartHeader>
        <LineChart
          data-testid='line-chart'
          data={hourlyData24}
          series={multiSeries}
          xKey='timestamp'
          filteredKeys={hidden}
        >
          <LineChartLegend>
            {multiSeries.map(s => (
              <Tooltip key={s.key}>
                <TooltipTrigger asChild>
                  <LineChartLegendItem seriesKey={s.key} onClick={() => toggle(s.key)}>
                    <LineChartHoverPopoverDot color={s.color} />
                    <span className='font-mono text-xs text-text-primary'>{s.label}</span>
                  </LineChartLegendItem>
                </TooltipTrigger>
                <TooltipContent>
                  {hidden.includes(s.key) ? 'Remove filter' : 'Click to filter'}
                </TooltipContent>
              </Tooltip>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * Two cards sharing a pointer, and it takes two mechanisms: `syncId` lines up the cursor and
 * tooltip through recharts, while `activeKey` shares the series highlight through our own
 * context.
 */
export const CrossChartHoverSync: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  // `syncId` syncs the *cursor X* (tooltip + brush) via recharts' own redux
  // middleware. `activeKey` + `onActiveKeyChange` sync the *series highlight*
  // (line dimming + legend hover) via our context. The two pair cleanly —
  // each owns the surface it controls and neither reinvents the other.
  const [activeKey, setActiveKey] = useState<string | null>(null);

  return (
    <div className='grid w-1120 grid-cols-2 gap-16'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Region A</ChartTitle>
        </ChartHeader>
        <LineChart
          data={hourlyDataA}
          series={multiSeries}
          xKey='timestamp'
          syncId='regions'
          activeKey={activeKey}
          onActiveKeyChange={setActiveKey}
        >
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>

      <Chart>
        <ChartHeader>
          <ChartTitle>Region B</ChartTitle>
        </ChartHeader>
        <LineChart
          data={hourlyDataB}
          series={multiSeries}
          xKey='timestamp'
          syncId='regions'
          activeKey={activeKey}
          onActiveKeyChange={setActiveKey}
        >
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * Drag across the plot to choose a range, then confirm in the popover — Enter or the button
 * emits `onZoomChange`, while Escape, an outside click or a new drag dismisses it. Slicing the
 * data to that range is yours, and so is the way back out.
 */
export const Zoom: StoryFn<typeof meta> = () => {
  const { formatDate, formatDateWithTimezone } = useChartTimeFormatters();
  const [visibleData, setVisibleData] = useState(dailyData60);
  const handleZoom = useCallback((range: LineChartZoomRange | null) => {
    if (!range) {
      setVisibleData(dailyData60);
      return;
    }
    setVisibleData(prev => prev.slice(range.fromIndex, range.toIndex + 1));
  }, []);
  const isZoomed = visibleData !== dailyData60;
  // Daily data — time is always 00:00 so the zoom popover renders date-only.
  const formatDateOnlyRange = useMemo(() => formatRange(formatDate), [formatDate]);

  const chartRef = useRef<HTMLDivElement>(null);

  function resetZoom() {
    handleZoom(null);
  }

  useEffect(() => {
    if (!isZoomed) return;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const target = event.target;
      const isAmbient =
        target === null || target === document.body || target === document.documentElement;
      const isInChart = target instanceof Node && chartRef.current?.contains(target);
      if (!isAmbient && !isInChart) return;
      event.preventDefault();
      handleZoom(null);
    };

    window.addEventListener('keydown', handleKey);

    return () => window.removeEventListener('keydown', handleKey);
  }, [isZoomed, handleZoom]);

  return (
    <div className='w-560'>
      <Chart ref={chartRef} data-testid='chart'>
        <ChartHeader>
          <ChartTitle>Drag on the plot, then click "Zoom in" — Esc to cancel</ChartTitle>
          <ChartActions alwaysVisible={isZoomed}>
            {isZoomed && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant='ghost'
                    color='neutral'
                    size='small'
                    aria-label='Reset time selection'
                    onClick={resetZoom}
                  >
                    <ZoomOut />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Reset time selection</TooltipContent>
              </Tooltip>
            )}
          </ChartActions>
        </ChartHeader>
        <LineChart
          data-testid='line-chart'
          data={visibleData}
          series={multiSeries}
          xKey='timestamp'
          onZoomChange={handleZoom}
        >
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody height={220}>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatDate} minTickGap={48} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} />
            ))}
            <LineChartTooltip xTickFormatter={formatDateWithTimezone} />
            <LineChartZoomBrush formatRange={formatDateOnlyRange} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * There is no `loading` prop: the state is composed from the same primitives as a populated
 * chart — `Skeleton` chips inside the legend and a bare `LineChartEmpty` for the dashed plot —
 * with `aria-busy` on the `Chart` left to the caller.
 */
export const Loading: StoryFn<typeof meta> = () => (
  <div className='grid w-1120 grid-cols-2 gap-16'>
    <Chart aria-busy='true' aria-live='polite'>
      <ChartHeader>
        <ChartTitle>No legend</ChartTitle>
      </ChartHeader>
      <LineChartEmpty />
    </Chart>

    <Chart aria-busy='true' aria-live='polite'>
      <ChartHeader>
        <ChartTitle>Top — JSX order</ChartTitle>
      </ChartHeader>
      <LineChartLegend>
        {[0, 1, 2].map(i => (
          <LineChartLegendItem key={i} seriesKey={`skeleton-${i}`}>
            <Skeleton width='72px' height='20px' rounded={4} />
          </LineChartLegendItem>
        ))}
      </LineChartLegend>
      <LineChartEmpty />
    </Chart>

    <Chart aria-busy='true' aria-live='polite'>
      <ChartHeader>
        <ChartTitle>Bottom — JSX order</ChartTitle>
      </ChartHeader>
      <LineChartEmpty />
      <LineChartLegend>
        {[0, 1, 2].map(i => (
          <LineChartLegendItem key={i} seriesKey={`skeleton-${i}`}>
            <Skeleton width='72px' height='20px' rounded={4} />
          </LineChartLegendItem>
        ))}
      </LineChartLegend>
    </Chart>

    <Chart aria-busy='true' aria-live='polite'>
      <ChartHeader>
        <ChartTitle>Left — wrapped in HStack</ChartTitle>
      </ChartHeader>
      <HStack flexGrow gap={12} align='stretch'>
        <LineChartLegend orientation='vertical'>
          {[0, 1, 2].map(i => (
            <LineChartLegendItem key={i} seriesKey={`skeleton-${i}`}>
              <Skeleton width='72px' height='20px' rounded={4} />
            </LineChartLegendItem>
          ))}
        </LineChartLegend>
        <LineChartEmpty className='min-w-0 flex-1' />
      </HStack>
    </Chart>

    <Chart aria-busy='true' aria-live='polite'>
      <ChartHeader>
        <ChartTitle>Right — wrapped in HStack</ChartTitle>
      </ChartHeader>
      <HStack flexGrow gap={12} align='stretch'>
        <LineChartEmpty className='min-w-0 flex-1' />
        <LineChartLegend orientation='vertical'>
          {[0, 1, 2].map(i => (
            <LineChartLegendItem key={i} seriesKey={`skeleton-${i}`}>
              <Skeleton width='72px' height='20px' rounded={4} />
            </LineChartLegendItem>
          ))}
        </LineChartLegend>
      </HStack>
    </Chart>
  </div>
);

type RefreshingPanel = 'none' | 'top' | 'bottom' | 'left' | 'right';

/**
 * Each panel loads for two seconds before swapping to data, and the refresh button replays it.
 * The skeleton and the real chart share an outer layout, so nothing but the content moves on
 * the swap.
 */
export const Refreshing: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  // Each panel runs its own two-second timer while it loads: on mount and after every reload.
  const [loading, setLoading] = useState<Record<RefreshingPanel, boolean>>({
    none: true,
    top: true,
    bottom: true,
    left: true,
    right: true,
  });

  useEffect(() => {
    if (!loading.none) return;
    const id = setTimeout(() => setLoading(prev => ({ ...prev, none: false })), 2000);
    return () => clearTimeout(id);
  }, [loading.none]);

  useEffect(() => {
    if (!loading.top) return;
    const id = setTimeout(() => setLoading(prev => ({ ...prev, top: false })), 2000);
    return () => clearTimeout(id);
  }, [loading.top]);

  useEffect(() => {
    if (!loading.bottom) return;
    const id = setTimeout(() => setLoading(prev => ({ ...prev, bottom: false })), 2000);
    return () => clearTimeout(id);
  }, [loading.bottom]);

  useEffect(() => {
    if (!loading.left) return;
    const id = setTimeout(() => setLoading(prev => ({ ...prev, left: false })), 2000);
    return () => clearTimeout(id);
  }, [loading.left]);

  useEffect(() => {
    if (!loading.right) return;
    const id = setTimeout(() => setLoading(prev => ({ ...prev, right: false })), 2000);
    return () => clearTimeout(id);
  }, [loading.right]);

  function reload(panel: RefreshingPanel) {
    setLoading(prev => ({ ...prev, [panel]: true }));
  }

  function reloadNone() {
    reload('none');
  }

  function reloadTop() {
    reload('top');
  }

  function reloadBottom() {
    reload('bottom');
  }

  function reloadLeft() {
    reload('left');
  }

  function reloadRight() {
    reload('right');
  }

  return (
    <div className='grid w-1120 grid-cols-2 gap-16'>
      <Chart aria-busy={loading.none} aria-live='polite'>
        <ChartHeader>
          <ChartTitle>No legend</ChartTitle>
          <ChartActions alwaysVisible>
            <Tooltip disabled={loading.none}>
              <TooltipTrigger asChild>
                <Button
                  variant='ghost'
                  color='neutral'
                  size='small'
                  aria-label='Reload'
                  disabled={loading.none}
                  onClick={reloadNone}
                >
                  <RefreshCcw />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Reload</TooltipContent>
            </Tooltip>
          </ChartActions>
        </ChartHeader>
        {loading.none ? (
          <LineChartEmpty />
        ) : (
          <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
            <LineChartBody>
              <LineChartGrid />
              <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
              <LineChartYAxis tickFormatter={formatYTick} />
              {multiSeries.map(s => (
                <LineChartLine key={s.key} seriesKey={s.key} />
              ))}
              <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
            </LineChartBody>
          </LineChart>
        )}
      </Chart>
      <Chart aria-busy={loading.top} aria-live='polite'>
        <ChartHeader>
          <ChartTitle>Top — JSX order</ChartTitle>
          <ChartActions alwaysVisible>
            <Tooltip disabled={loading.top}>
              <TooltipTrigger asChild>
                <Button
                  variant='ghost'
                  color='neutral'
                  size='small'
                  aria-label='Reload'
                  disabled={loading.top}
                  onClick={reloadTop}
                >
                  <RefreshCcw />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Reload</TooltipContent>
            </Tooltip>
          </ChartActions>
        </ChartHeader>
        {loading.top ? (
          <>
            <LineChartLegend orientation='horizontal'>
              {[0, 1, 2].map(i => (
                <LineChartLegendItem key={i} seriesKey={`skeleton-${i}`}>
                  <Skeleton width='72px' height='20px' rounded={4} />
                </LineChartLegendItem>
              ))}
            </LineChartLegend>
            <LineChartEmpty />
          </>
        ) : (
          <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
            <LineChartLegend orientation='horizontal'>
              {multiSeries.map(s => (
                <LineChartLegendItem key={s.key} seriesKey={s.key}>
                  <LineChartHoverPopoverDot color={s.color} />
                  <span className='font-mono text-xs text-text-primary'>{s.label}</span>
                </LineChartLegendItem>
              ))}
            </LineChartLegend>
            <LineChartBody>
              <LineChartGrid />
              <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
              <LineChartYAxis tickFormatter={formatYTick} />
              {multiSeries.map(s => (
                <LineChartLine key={s.key} seriesKey={s.key} />
              ))}
              <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
            </LineChartBody>
          </LineChart>
        )}
      </Chart>
      <Chart aria-busy={loading.bottom} aria-live='polite'>
        <ChartHeader>
          <ChartTitle>Bottom — JSX order</ChartTitle>
          <ChartActions alwaysVisible>
            <Tooltip disabled={loading.bottom}>
              <TooltipTrigger asChild>
                <Button
                  variant='ghost'
                  color='neutral'
                  size='small'
                  aria-label='Reload'
                  disabled={loading.bottom}
                  onClick={reloadBottom}
                >
                  <RefreshCcw />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Reload</TooltipContent>
            </Tooltip>
          </ChartActions>
        </ChartHeader>
        {loading.bottom ? (
          <>
            <LineChartEmpty />
            <LineChartLegend orientation='horizontal'>
              {[0, 1, 2].map(i => (
                <LineChartLegendItem key={i} seriesKey={`skeleton-${i}`}>
                  <Skeleton width='72px' height='20px' rounded={4} />
                </LineChartLegendItem>
              ))}
            </LineChartLegend>
          </>
        ) : (
          <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
            <LineChartBody>
              <LineChartGrid />
              <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
              <LineChartYAxis tickFormatter={formatYTick} />
              {multiSeries.map(s => (
                <LineChartLine key={s.key} seriesKey={s.key} />
              ))}
              <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
            </LineChartBody>
            <LineChartLegend orientation='horizontal'>
              {multiSeries.map(s => (
                <LineChartLegendItem key={s.key} seriesKey={s.key}>
                  <LineChartHoverPopoverDot color={s.color} />
                  <span className='font-mono text-xs text-text-primary'>{s.label}</span>
                </LineChartLegendItem>
              ))}
            </LineChartLegend>
          </LineChart>
        )}
      </Chart>
      <Chart aria-busy={loading.left} aria-live='polite'>
        <ChartHeader>
          <ChartTitle>Left — wrapped in HStack</ChartTitle>
          <ChartActions alwaysVisible>
            <Tooltip disabled={loading.left}>
              <TooltipTrigger asChild>
                <Button
                  variant='ghost'
                  color='neutral'
                  size='small'
                  aria-label='Reload'
                  disabled={loading.left}
                  onClick={reloadLeft}
                >
                  <RefreshCcw />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Reload</TooltipContent>
            </Tooltip>
          </ChartActions>
        </ChartHeader>
        {loading.left ? (
          <HStack flexGrow gap={12} align='stretch'>
            <LineChartLegend orientation='vertical'>
              {[0, 1, 2].map(i => (
                <LineChartLegendItem key={i} seriesKey={`skeleton-${i}`}>
                  <Skeleton width='72px' height='20px' rounded={4} />
                </LineChartLegendItem>
              ))}
            </LineChartLegend>
            <LineChartEmpty className='min-w-0 flex-1' />
          </HStack>
        ) : (
          <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
            <HStack flexGrow gap={12} align='stretch'>
              <LineChartLegend orientation='vertical'>
                {multiSeries.map(s => (
                  <LineChartLegendItem key={s.key} seriesKey={s.key}>
                    <LineChartHoverPopoverDot color={s.color} />
                    <span className='font-mono text-xs text-text-primary'>{s.label}</span>
                  </LineChartLegendItem>
                ))}
              </LineChartLegend>
              <LineChartBody>
                <LineChartGrid />
                <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
                <LineChartYAxis tickFormatter={formatYTick} />
                {multiSeries.map(s => (
                  <LineChartLine key={s.key} seriesKey={s.key} />
                ))}
                <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
              </LineChartBody>
            </HStack>
          </LineChart>
        )}
      </Chart>
      <Chart aria-busy={loading.right} aria-live='polite'>
        <ChartHeader>
          <ChartTitle>Right — wrapped in HStack</ChartTitle>
          <ChartActions alwaysVisible>
            <Tooltip disabled={loading.right}>
              <TooltipTrigger asChild>
                <Button
                  variant='ghost'
                  color='neutral'
                  size='small'
                  aria-label='Reload'
                  disabled={loading.right}
                  onClick={reloadRight}
                >
                  <RefreshCcw />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Reload</TooltipContent>
            </Tooltip>
          </ChartActions>
        </ChartHeader>
        {loading.right ? (
          <HStack flexGrow gap={12} align='stretch'>
            <LineChartEmpty className='min-w-0 flex-1' />
            <LineChartLegend orientation='vertical'>
              {[0, 1, 2].map(i => (
                <LineChartLegendItem key={i} seriesKey={`skeleton-${i}`}>
                  <Skeleton width='72px' height='20px' rounded={4} />
                </LineChartLegendItem>
              ))}
            </LineChartLegend>
          </HStack>
        ) : (
          <LineChart data={hourlyData24} series={multiSeries} xKey='timestamp'>
            <HStack flexGrow gap={12} align='stretch'>
              <LineChartBody>
                <LineChartGrid />
                <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
                <LineChartYAxis tickFormatter={formatYTick} />
                {multiSeries.map(s => (
                  <LineChartLine key={s.key} seriesKey={s.key} />
                ))}
                <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
              </LineChartBody>
              <LineChartLegend orientation='vertical'>
                {multiSeries.map(s => (
                  <LineChartLegendItem key={s.key} seriesKey={s.key}>
                    <LineChartHoverPopoverDot color={s.color} />
                    <span className='font-mono text-xs text-text-primary'>{s.label}</span>
                  </LineChartLegendItem>
                ))}
              </LineChartLegend>
            </HStack>
          </LineChart>
        )}
      </Chart>
    </div>
  );
};

/**
 * `LineChartEmpty` keeps the dashed plot frame and puts the message inside it, so a card with
 * no data still reads as a chart rather than as something broken.
 */
export const Empty: StoryFn<typeof meta> = () => (
  <div className='w-560'>
    <Chart>
      <ChartHeader>
        <ChartTitle>No data</ChartTitle>
      </ChartHeader>
      <LineChartEmpty>No data</LineChartEmpty>
    </Chart>
  </div>
);

/**
 * A thousand hourly samples in one card: drag to zoom and the header's control restores the
 * full range. The story slices the data itself, exactly as a consumer has to.
 */
export const LongTimeRange: StoryFn<typeof meta> = () => {
  const { formatDate, formatDateTime, formatDateTimeWithTimezone } = useChartTimeFormatters();
  const formatDateTimeRangeText = useMemo(() => formatRange(formatDateTime), [formatDateTime]);
  const [range, setRange] = useState<LineChartZoomRange | null>(null);
  const visibleData = useMemo(() => {
    if (!range) return hourlyData1000;
    return hourlyData1000.slice(range.fromIndex, range.toIndex + 1);
  }, [range]);

  function resetRange() {
    setRange(null);
  }

  return (
    <div className='w-720'>
      <Chart>
        <ChartHeader>
          <ChartTitle>1,000 hourly samples — drag to zoom</ChartTitle>
          <ChartActions alwaysVisible={range !== null}>
            {range !== null && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant='ghost'
                    color='neutral'
                    size='small'
                    aria-label='Reset time selection'
                    onClick={resetRange}
                  >
                    <ZoomOut />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Reset time selection</TooltipContent>
              </Tooltip>
            )}
          </ChartActions>
        </ChartHeader>
        <LineChart data={visibleData} series={multiSeries} xKey='timestamp' onZoomChange={setRange}>
          <LineChartLegend>
            {multiSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody height={220}>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatDate} minTickGap={64} />
            <LineChartYAxis tickFormatter={formatYTick} />
            {multiSeries.map(s => (
              <LineChartLine key={s.key} seriesKey={s.key} disableAnimation />
            ))}
            <LineChartTooltip xTickFormatter={formatDateTimeWithTimezone} />
            <LineChartZoomBrush formatRange={formatDateTimeRangeText} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

const SPIKE_DESCRIPTION = 'Attack spike from 11:20 to 11:52, peak 3,250 per 5 minutes';

/**
 * `LineChartRange` marks a time window — an attack spike, an incident — against the usual level
 * for the same time. The window gets a danger fill with dashed edges, the series named by
 * `seriesKey` turns red inside it, and the start and end labels sit outside the edges. An edge
 * between two buckets (11:52 here) lands between them rather than snapping to one.
 */
export const HighlightedRange: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='w-800'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Attacks per 5 minutes</ChartTitle>
        </ChartHeader>
        <LineChart data-testid='line-chart' data={spikeData} series={spikeSeries} xKey='timestamp'>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            <LineChartRange
              from={SPIKE_START}
              to={SPIKE_END}
              seriesKey='attacks'
              startLabel={formatHour(SPIKE_START)}
              endLabel={formatHour(SPIKE_END)}
              description={SPIKE_DESCRIPTION}
            />
            <LineChartLine seriesKey='attacks' curve='linear' />
            <LineChartLine seriesKey='usual' curve='linear' />
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * Hovering a bucket inside the range paints the ranged series' popover dot red, so the reader
 * can tell the anomaly from the usual level at a glance. The bucket heading (`11:25 – 11:30`) is
 * plain `xTickFormatter` work — the consumer knows the bucket size, the chart does not.
 */
export const HighlightedRangeHover: StoryFn<typeof meta> = () => {
  const { formatHour } = useChartTimeFormatters();
  const formatBucket = (value: unknown) =>
    `${formatHour(value)} – ${formatHour(Number(value) + SPIKE_BUCKET_MS)}`;
  return (
    <div className='w-800'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Attacks per 5 minutes</ChartTitle>
        </ChartHeader>
        <LineChart data-testid='line-chart' data={spikeData} series={spikeSeries} xKey='timestamp'>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            <LineChartRange
              from={SPIKE_START}
              to={SPIKE_END}
              seriesKey='attacks'
              startLabel={formatHour(SPIKE_START)}
              endLabel={formatHour(SPIKE_END)}
              description={SPIKE_DESCRIPTION}
            />
            <LineChartLine seriesKey='attacks' curve='linear' />
            <LineChartLine seriesKey='usual' curve='linear' />
            <LineChartTooltip xTickFormatter={formatBucket} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * Leave out `to` for a range that has not ended: it runs to the plot's right edge and the end
 * label defaults to `Ongoing`, drawn inside the range.
 */
export const OngoingRange: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='w-800'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Attacks per 5 minutes</ChartTitle>
        </ChartHeader>
        <LineChart data-testid='line-chart' data={spikeData} series={spikeSeries} xKey='timestamp'>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            <LineChartRange
              from={SPIKE_START}
              seriesKey='attacks'
              startLabel={formatHour(SPIKE_START)}
              description='Attack spike since 11:20, ongoing'
            />
            <LineChartLine seriesKey='attacks' curve='linear' />
            <LineChartLine seriesKey='usual' curve='linear' />
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * Mount one `LineChartRange` per window. With two or more visible the labels drop out — the
 * fills say enough — and a range that began before the first bucket clamps to the plot's left
 * edge. Every description still reaches the screen-reader list.
 */
export const SeveralRanges: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='w-800'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Attacks per 5 minutes</ChartTitle>
        </ChartHeader>
        <LineChart data-testid='line-chart' data={spikeData} series={spikeSeries} xKey='timestamp'>
          <LineChartBody>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            <LineChartRange
              from={EARLY_START}
              to={EARLY_END}
              seriesKey='attacks'
              description='Scan from 10:00 to 10:40'
            />
            <LineChartRange
              from={SPIKE_START}
              to={SPIKE_END}
              seriesKey='attacks'
              description={SPIKE_DESCRIPTION}
            />
            <LineChartLine seriesKey='attacks' curve='linear' />
            <LineChartLine seriesKey='usual' curve='linear' />
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};

/**
 * The full anatomy: header, a legend row and a 140px plot. The usual level is an ordinary
 * dashed series, so its legend item keeps the square dot like any other.
 */
export const RangeWithLegend: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  return (
    <div className='w-800'>
      <Chart>
        <ChartHeader>
          <ChartTitle>Attacks per 5 minutes</ChartTitle>
        </ChartHeader>
        <LineChart data-testid='line-chart' data={spikeData} series={spikeSeries} xKey='timestamp'>
          <LineChartLegend>
            {spikeSeries.map(s => (
              <LineChartLegendItem key={s.key} seriesKey={s.key}>
                <LineChartHoverPopoverDot color={s.color} />
                <span className='font-mono text-xs text-text-primary'>{s.label}</span>
              </LineChartLegendItem>
            ))}
          </LineChartLegend>
          <LineChartBody height={140}>
            <LineChartGrid />
            <LineChartXAxis tickFormatter={formatHour} minTickGap={32} />
            <LineChartYAxis tickFormatter={formatYTick} />
            <LineChartRange
              from={SPIKE_START}
              to={SPIKE_END}
              seriesKey='attacks'
              startLabel={formatHour(SPIKE_START)}
              endLabel={formatHour(SPIKE_END)}
              description={SPIKE_DESCRIPTION}
            />
            <LineChartLine seriesKey='attacks' curve='linear' />
            <LineChartLine seriesKey='usual' curve='linear' />
            <LineChartTooltip xTickFormatter={formatHourWithTimezone} />
          </LineChartBody>
        </LineChart>
      </Chart>
    </div>
  );
};
