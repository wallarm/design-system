import type { ComponentProps } from 'react';

import { ChartLegendItem, useChartState } from '@wallarm-org/behaviors/react';

import { chartLegendItemClasses, chartSeriesColor, cn, focusRingClasses } from '../../../recipes';
import { dotClasses } from './classes';

export type DataChartLegendItemProps = ComponentProps<typeof ChartLegendItem>;

/** A series toggle: its dot (hollow when hidden) and its label; hover dims the other series. */
export function DataChartLegendItem({
  row,
  className,
  children,
  ...props
}: DataChartLegendItemProps) {
  const index = useChartState(state => state.model.rowIndex(row));
  const series = useChartState(state => state.model.rows[index]);
  return (
    <ChartLegendItem
      row={row}
      {...props}
      className={cn(focusRingClasses, chartLegendItemClasses, className)}
    >
      <span
        aria-hidden='true'
        className={cn(dotClasses, chartSeriesColor({ index, tone: series?.tone }))}
      />
      {children ?? series?.label}
    </ChartLegendItem>
  );
}
DataChartLegendItem.displayName = 'DataChartLegendItem';
