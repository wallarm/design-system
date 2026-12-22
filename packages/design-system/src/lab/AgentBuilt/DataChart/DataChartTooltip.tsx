import type { ComponentProps } from 'react';
import { ChartTooltip } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { tooltipClasses } from './classes';

export type DataChartTooltipProps = ComponentProps<typeof ChartTooltip>;

/** The DS hover card on the active point: `aria-hidden`, the readout says the same. */
export function DataChartTooltip({ className, ...props }: DataChartTooltipProps) {
  return <ChartTooltip {...props} className={cn(tooltipClasses, className)} />;
}
DataChartTooltip.displayName = 'DataChartTooltip';
