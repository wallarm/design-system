import type { ComponentProps } from 'react';
import { ChartLegendItem } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { dotClasses, legendItemClasses } from './classes';

export type DataChartLegendItemProps = ComponentProps<typeof ChartLegendItem> & {
  /** The series' color class (`seriesColor(i)`). */
  color?: string;
};

/** A series toggle: its dot (hollow when hidden) and name; hover dims the other series. */
export function DataChartLegendItem({
  color,
  className,
  children,
  ...props
}: DataChartLegendItemProps) {
  return (
    <ChartLegendItem {...props} className={cn(legendItemClasses, className)}>
      <span aria-hidden='true' className={cn(dotClasses, color)} />
      {children}
    </ChartLegendItem>
  );
}
DataChartLegendItem.displayName = 'DataChartLegendItem';
