import type { ComponentProps } from 'react';

import { ChartAxis } from '@wallarm-org/behaviors/react';

import { chartAxisClasses, cn } from '../../../recipes';

export type IncidentLanesAxisProps = ComponentProps<typeof ChartAxis>;

/** The times under the lanes (`side='bottom'`) or the services beside them (`side='left'`). */
export function IncidentLanesAxis({ className, ...props }: IncidentLanesAxisProps) {
  return <ChartAxis {...props} className={cn(chartAxisClasses, className)} />;
}
IncidentLanesAxis.displayName = 'IncidentLanesAxis';
