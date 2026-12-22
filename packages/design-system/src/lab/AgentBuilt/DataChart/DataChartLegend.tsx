import type { ComponentProps } from 'react';
import { ChartLegend } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { legendClasses } from './classes';

export type DataChartLegendProps = ComponentProps<typeof ChartLegend>;

/** The legend: a named group of series toggles. */
export function DataChartLegend({ className, ...props }: DataChartLegendProps) {
  return <ChartLegend {...props} className={cn(legendClasses, className)} />;
}
DataChartLegend.displayName = 'DataChartLegend';
