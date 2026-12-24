import {
  BarList,
  BarListBar,
  BarListItem,
  BarListLabel,
  BarListPercent,
  BarListSkeleton,
  BarListValue,
} from '@wallarm-org/design-system/BarList';
import {
  Chart,
  type ChartColor,
  ChartEmpty,
  ChartHeader,
  ChartTitle,
} from '@wallarm-org/design-system/Chart';
import * as z from 'zod';

import { defineComponent, subsetOf, unique } from '../core/define';
import { formatNumber, numberFormat } from '../core/format';
import { ChartSkeleton } from '../render/ChartSkeleton';

/** The chart palette the catalog offers; shared by every chart entry. */
export const CHART_COLORS = subsetOf<ChartColor>()([
  'brand',
  'blue',
  'green',
  'red',
  'amber',
  'purple',
  'slate',
]);

export const BarListComponent = defineComponent({
  name: 'BarList',
  description: 'A ranked top-N breakdown (endpoints, IPs, attack types). Send rows sorted.',
  props: z.object({
    title: z.string(),
    format: numberFormat,
    items: z
      .array(
        z.object({
          label: z.string(),
          value: z.number(),
          color: z.enum(CHART_COLORS).optional(),
          percent: z
            .number()
            .min(0)
            .max(100)
            .optional()
            .describe('Share of a total the rows do not add up to (a cut list); else computed'),
        }),
      )
      .refine(unique('label'), 'labels must be unique'),
  }),
  Skeleton: ({ title }) => (
    <ChartSkeleton title={title}>
      <BarListSkeleton />
    </ChartSkeleton>
  ),
  View: ({ props }) => {
    const { items } = props;
    // A passed percent may have a decimal ("42.2%", "99.9%"): one column width fits them all.
    const hasPercent = items.some(item => item.percent !== undefined);
    return (
      <Chart className='h-full'>
        <ChartHeader>
          <ChartTitle>{props.title}</ChartTitle>
        </ChartHeader>
        {items.length === 0 ? (
          <ChartEmpty>No data</ChartEmpty>
        ) : (
          <BarList max={items.reduce((sum, item) => sum + item.value, 0)}>
            {items.map(item => (
              <BarListItem key={item.label} value={item.value}>
                <BarListBar color={item.color} />
                <BarListLabel>{item.label}</BarListLabel>
                <BarListValue>
                  {formatNumber(item.value, props.format)}
                  {/* undefined, not false: BarListPercent then prints the share it computes. */}
                  <BarListPercent className={hasPercent ? 'min-w-40' : undefined}>
                    {item.percent === undefined ? undefined : (
                      <>
                        {Number(item.percent.toFixed(1))}
                        <span data-slot='bar-list-percent-symbol' className='text-text-secondary'>
                          %
                        </span>
                      </>
                    )}
                  </BarListPercent>
                </BarListValue>
              </BarListItem>
            ))}
          </BarList>
        )}
      </Chart>
    );
  },
});
