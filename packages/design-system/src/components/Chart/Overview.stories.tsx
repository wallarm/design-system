import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { formatFullNumber } from '../../utils/abbreviateNumber';
import { Badge } from '../Badge';
import { BarList } from '../BarList/BarList';
import { BarListBar } from '../BarList/BarListBar';
import { BarListItem } from '../BarList/BarListItem';
import { BarListLabel } from '../BarList/BarListLabel';
import { BarListPercent } from '../BarList/BarListPercent';
import { BarListValue } from '../BarList/BarListValue';
import { Funnel, FunnelStep } from '../Funnel';
import {
  HorizontalBarStack,
  type HorizontalBarStackDatum,
} from '../HorizontalBarStack/HorizontalBarStack';
import { hourlyData24, singleSeries } from '../LineChart/lib/sampleData';
import { LineChart } from '../LineChart/LineChart';
import { LineChartBody } from '../LineChart/LineChartBody';
import { LineChartGrid } from '../LineChart/LineChartGrid';
import { LineChartLine } from '../LineChart/LineChartLine';
import { LineChartTooltip } from '../LineChart/LineChartTooltip';
import { LineChartXAxis } from '../LineChart/LineChartXAxis';
import { LineChartYAxis } from '../LineChart/LineChartYAxis';
import { Metric } from '../Metric/Metric';
import { MetricCaption } from '../Metric/MetricCaption';
import { MetricDelta } from '../Metric/MetricDelta';
import { MetricHeader } from '../Metric/MetricHeader';
import { MetricTotal } from '../Metric/MetricTotal';
import { MetricValue } from '../Metric/MetricValue';
import { LegendDot } from '../PieChart/LegendDot';
import { PieChart } from '../PieChart/PieChart';
import {
  PieChartCenter,
  PieChartCenterLabel,
  PieChartCenterValue,
} from '../PieChart/PieChartCenter';
import type { PieChartDatum } from '../PieChart/PieChartContext';
import { PieChartDonut } from '../PieChart/PieChartDonut';
import { PieChartLegend } from '../PieChart/PieChartLegend';
import { PieChartLegendItem } from '../PieChart/PieChartLegendItem';
import { PieChartLegendPercent } from '../PieChart/PieChartLegendPercent';
import { PieChartLegendValue } from '../PieChart/PieChartLegendValue';
import { Chart } from './Chart';
import { ChartHeader } from './ChartHeader';
import { ChartTitle } from './ChartTitle';
import { useChartTimeFormatters } from './hooks/useChartTimeFormatters';
import type { ChartColor } from './types';

const formatValue = (n: number) => n.toLocaleString('en-US');
const formatYTick = (value: unknown) => formatFullNumber(Number(value));

const barRows: { name: string; value: number; color: ChartColor }[] = [
  { name: '/api/v1/users', value: 1240, color: 'brand' },
  { name: '/api/v1/auth/login', value: 890, color: 'green' },
  { name: '/api/v1/orders', value: 612, color: 'blue' },
  { name: '/api/v1/products', value: 358, color: 'amber' },
  { name: '/api/v1/search', value: 174, color: 'red' },
];
const barTotal = barRows.reduce((sum, r) => sum + r.value, 0);

const pieRows = [
  { name: '4XX', value: 35, color: 'amber' as const, badgeColor: 'amber' as const },
  { name: '2XX', value: 31, color: 'green' as const, badgeColor: 'green' as const },
  { name: '5XX', value: 15, color: 'red' as const, badgeColor: 'red' as const },
  { name: '3XX', value: 18, color: 'blue' as const, badgeColor: 'blue' as const },
  { name: '1XX', value: 1, color: 'slate' as const, badgeColor: 'slate' as const },
];
const pieTotal = pieRows.reduce((sum, r) => sum + r.value, 0);

const severityData: HorizontalBarStackDatum[] = [
  { name: 'Critical', value: 42, color: 'red' },
  { name: 'High', value: 31, color: 'brand' },
  { name: 'Medium', value: 18, color: 'amber' },
];

const funnelSteps = [
  { name: 'Detected', value: 1200, caption: 'All flagged requests' },
  { name: 'Reviewed', value: 430, caption: 'Checked by an analyst' },
  { name: 'Confirmed FP', value: 310, caption: 'Marked as false positive' },
];

const DESCRIPTION = [
  'The family of self-contained charts for a dashboard card: each owns its own data and they all share one frame — `Chart`, with `ChartHeader`, `ChartTitle` and `ChartActions`.',
  "This page is the family portrait, for checking they still read as one system after any one of them changes; the API and the interaction stories live on each chart's own page, and `Chart` by itself is the frame rather than a chart to reach for.",
].join(' ');

const meta = {
  title: 'Charts/Overview',
  parameters: {
    layout: 'padded',
    docs: { description: { component: DESCRIPTION } },
  },
  tags: ['autodocs'],
} satisfies Meta;

export default meta;

/**
 * One card per chart, at its default: a `BarList` top-five, a `PieChart` share-of-total, a
 * `LineChart` over time, a `HorizontalBarStack` composition, a bare `Metric` and a `Funnel` of steps.
 */
export const Default: StoryFn<typeof meta> = () => {
  const { formatHour, formatHourWithTimezone } = useChartTimeFormatters();
  const formatHoveredValue = (datum: PieChartDatum) => formatValue(datum.value);

  return (
    <div className='flex w-832 flex-col gap-16'>
      <div className='grid grid-cols-2 gap-16'>
        <Chart>
          <ChartHeader>
            <ChartTitle>Top 5 endpoints</ChartTitle>
          </ChartHeader>
          <BarList max={barTotal}>
            {barRows.map(row => (
              <BarListItem key={row.name} value={row.value}>
                <BarListBar />
                <BarListLabel>{row.name}</BarListLabel>
                <BarListValue>
                  {formatValue(row.value)}
                  <BarListPercent />
                </BarListValue>
              </BarListItem>
            ))}
          </BarList>
        </Chart>
        <Chart>
          <ChartHeader>
            <ChartTitle>Response status</ChartTitle>
          </ChartHeader>
          <PieChart data={pieRows} total={pieTotal}>
            <PieChartDonut>
              <PieChartCenter>
                <PieChartCenterValue formatHoveredValue={formatHoveredValue}>
                  {formatValue(pieTotal)}
                </PieChartCenterValue>
                <PieChartCenterLabel
                  className='whitespace-nowrap'
                  pluralize={{ one: 'request', other: 'requests' }}
                />
              </PieChartCenter>
            </PieChartDonut>
            <PieChartLegend>
              {pieRows.map(row => (
                <PieChartLegendItem key={row.name} name={row.name}>
                  <Badge color={row.badgeColor} type='secondary' textVariant='code'>
                    {row.name}
                  </Badge>
                  <PieChartLegendValue>
                    {formatValue(row.value)}
                    <LegendDot />
                    <PieChartLegendPercent />
                  </PieChartLegendValue>
                </PieChartLegendItem>
              ))}
            </PieChartLegend>
          </PieChart>
        </Chart>
      </div>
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
      <div className='grid grid-cols-2 gap-16'>
        <Chart>
          <ChartHeader>
            <ChartTitle>Findings by severity</ChartTitle>
          </ChartHeader>
          <HorizontalBarStack data={severityData}>
            <MetricHeader>
              <MetricValue>91</MetricValue>
              <MetricDelta value={10} trend='up' sentiment='negative' />
            </MetricHeader>
          </HorizontalBarStack>
        </Chart>
        <Chart>
          <ChartHeader>
            <ChartTitle>Blocked attacks</ChartTitle>
          </ChartHeader>
          <Metric>
            <MetricHeader>
              <MetricValue>91</MetricValue>
              <MetricTotal connector='of'>120</MetricTotal>
              <MetricDelta value={10} trend='up' sentiment='negative' />
            </MetricHeader>
            <MetricCaption>Last 24 hours</MetricCaption>
          </Metric>
        </Chart>
      </div>
      <Chart>
        <ChartHeader>
          <ChartTitle>False positives</ChartTitle>
        </ChartHeader>
        <Funnel>
          {funnelSteps.map(step => (
            <FunnelStep key={step.name} {...step} />
          ))}
        </Funnel>
      </Chart>
    </div>
  );
};
