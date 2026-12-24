import type { ComponentProps } from 'react';

import { ChartGrid } from '@wallarm-org/behaviors/react';

import { chartGridLineClasses, cn } from '../../../recipes';

export type DataChartGridProps = ComponentProps<typeof ChartGrid>;

/** Hairlines across the plot at the value ticks. */
export function DataChartGrid({ className, ...props }: DataChartGridProps) {
  return <ChartGrid {...props} className={cn(chartGridLineClasses, className)} />;
}
DataChartGrid.displayName = 'DataChartGrid';
