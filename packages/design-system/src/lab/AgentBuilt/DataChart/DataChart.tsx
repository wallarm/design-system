import type { ComponentProps } from 'react';
import { ChartRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { dataChartClasses } from './classes';

export type DataChartProps = ComponentProps<typeof ChartRoot>;

/** The chart: its model and options, the legend, plot and tooltip inside it. */
export function DataChart({ className, ...props }: DataChartProps) {
  return <ChartRoot {...props} className={cn(dataChartClasses, className)} />;
}
DataChart.displayName = 'DataChart';
