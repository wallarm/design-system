import type { ComponentProps } from 'react';

import { ChartAxis } from '@wallarm-org/behaviors/react';

import { chartAxisClasses, cn } from '../../../recipes';

export type DataChartYAxisProps = Omit<ComponentProps<typeof ChartAxis>, 'side'>;

/** The value labels (or a heatmap's row labels) beside the plot, centered on their lines. */
export function DataChartYAxis({ className, ...props }: DataChartYAxisProps) {
  return <ChartAxis side='left' {...props} className={cn(chartAxisClasses, className)} />;
}
DataChartYAxis.displayName = 'DataChartYAxis';
