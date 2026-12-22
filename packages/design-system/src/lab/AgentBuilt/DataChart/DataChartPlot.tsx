import type { ChartLayout } from '@wallarm-org/behaviors';
import { ChartPlot, type ChartPlotProps } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { plotClasses } from './classes';

export type DataChartPlotProps<L extends ChartLayout> = ChartPlotProps<L>;

/** The plot: the chart's tab stop and pointer surface, 240px tall, with the DS focus ring. */
export function DataChartPlot<L extends ChartLayout = ChartLayout>({
  className,
  ...props
}: DataChartPlotProps<L>) {
  return <ChartPlot<L> {...props} className={cn(plotClasses, className)} />;
}
DataChartPlot.displayName = 'DataChartPlot';
