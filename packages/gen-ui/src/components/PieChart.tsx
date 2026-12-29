import { Badge, type BadgeColor } from '@wallarm-org/design-system/Badge';
import { Chart, ChartEmpty, ChartHeader, ChartTitle } from '@wallarm-org/design-system/Chart';
import {
  LegendDot,
  PieChart,
  PieChartCenter,
  PieChartCenterLabel,
  PieChartCenterValue,
  type PieChartDatum,
  PieChartDonut,
  PieChartLegend,
  PieChartLegendItem,
  PieChartLegendPercent,
  PieChartLegendValue,
  PieChartSkeleton,
} from '@wallarm-org/design-system/PieChart';
import * as z from 'zod';

import { defineComponent, unique } from '../core/define';
import { formatNumber, numberFormat } from '../core/format';
import { ChartSkeleton } from '../render/ChartSkeleton';
import { CHART_COLORS } from './BarList';

/**
 * A legend row is told apart by its label's Badge in the slice's colour, as the design system's
 * own PieChart does it. The Badge palette has no brand or purple: the nearest hue stands in.
 */
const LEGEND_COLOR: Record<(typeof CHART_COLORS)[number], BadgeColor> = {
  brand: 'w-orange',
  blue: 'blue',
  green: 'green',
  red: 'red',
  amber: 'amber',
  purple: 'violet',
  slate: 'slate',
};

export const PieChartComponent = defineComponent({
  name: 'PieChart',
  description:
    'A donut with a legend for the share of a whole (attack types, response status codes, traffic sources) where the parts add up to a meaningful total; 2-6 slices read best. Use BarList instead to compare magnitudes or rank many rows. items: unique labels, values are counts (percents are computed). centerLabel names the total in the middle, e.g. "requests".',
  props: z.object({
    title: z.string(),
    format: numberFormat,
    centerLabel: z.string().optional(),
    items: z
      .array(
        z.object({
          label: z.string(),
          value: z.number(),
          color: z.enum(CHART_COLORS).optional(),
        }),
      )
      .refine(unique('label'), 'labels must be unique'),
  }),
  Skeleton: ({ title }) => (
    <ChartSkeleton title={title}>
      <PieChartSkeleton />
    </ChartSkeleton>
  ),
  View: ({ props }) => {
    const { items } = props;
    const data: PieChartDatum[] = items.map(item => ({
      name: item.label,
      value: item.value,
      color: item.color,
    }));
    const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0); // DS coerces negatives to 0
    const formatHovered = (datum: PieChartDatum) => formatNumber(datum.value, props.format);
    return (
      <Chart className='h-full'>
        <ChartHeader>
          <ChartTitle>{props.title}</ChartTitle>
        </ChartHeader>
        {items.length === 0 ? (
          <ChartEmpty>No data</ChartEmpty>
        ) : (
          <PieChart data={data}>
            <PieChartDonut>
              <PieChartCenter>
                <PieChartCenterValue formatHoveredValue={formatHovered}>
                  {formatNumber(total, props.format)}
                </PieChartCenterValue>
                {props.centerLabel && (
                  <PieChartCenterLabel className='whitespace-nowrap'>
                    {props.centerLabel}
                  </PieChartCenterLabel>
                )}
              </PieChartCenter>
            </PieChartDonut>
            <PieChartLegend>
              {items.map(item => (
                <PieChartLegendItem key={item.label} name={item.label}>
                  {/* A Badge never shrinks: the wrapper clips a label longer than the row. */}
                  <span className='flex min-w-0 overflow-hidden'>
                    {/* A slice without a colour is drawn slate, and so is its Badge. */}
                    <Badge
                      color={LEGEND_COLOR[item.color ?? 'slate']}
                      type='secondary'
                      textVariant='code'
                    >
                      {item.label}
                    </Badge>
                  </span>
                  <PieChartLegendValue>
                    {formatNumber(item.value, props.format)}
                    <LegendDot />
                    <PieChartLegendPercent />
                  </PieChartLegendValue>
                </PieChartLegendItem>
              ))}
            </PieChartLegend>
          </PieChart>
        )}
      </Chart>
    );
  },
});
