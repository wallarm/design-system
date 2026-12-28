import type { ComponentProps } from 'react';

import { ChartAxis } from '@wallarm-org/behaviors/react';

import { chartAxisClasses, cn } from '../../../recipes';

export type DataChartXAxisProps = Omit<ComponentProps<typeof ChartAxis>, 'side'>;

/** The x labels under the plot, thinned to fit. */
export function DataChartXAxis({ className, ...props }: DataChartXAxisProps) {
  return <ChartAxis side='bottom' {...props} className={cn(chartAxisClasses, className)} />;
}
DataChartXAxis.displayName = 'DataChartXAxis';
