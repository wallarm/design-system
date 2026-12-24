import type { ComponentProps } from 'react';

import { ChartGrid } from '@wallarm-org/behaviors/react';

import { chartGridLineClasses, cn } from '../../../recipes';

export type IncidentLanesGridProps = Omit<ComponentProps<typeof ChartGrid>, 'axis'>;

/** Hairlines down the plot at the time ticks. */
export function IncidentLanesGrid({ className, ...props }: IncidentLanesGridProps) {
  return <ChartGrid axis='x' {...props} className={cn(chartGridLineClasses, className)} />;
}
IncidentLanesGrid.displayName = 'IncidentLanesGrid';
