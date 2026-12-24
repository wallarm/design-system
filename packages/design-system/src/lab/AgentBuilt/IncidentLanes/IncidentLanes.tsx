import type { ComponentProps } from 'react';

import type { ChartModel } from '@wallarm-org/behaviors';
import { ChartRoot } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { lanesClasses } from './classes';

export interface IncidentLanesProps extends Omit<
  ComponentProps<typeof ChartRoot>,
  'model' | 'label'
> {
  /** Incidents as cells: `rowsToMatrix(incidents, { x: start, y: service, value: duration })`. */
  data: ChartModel;
  /** The chart's name. */
  label: string;
}

/**
 * Incidents as time ranges, a lane a service. Left and Right walk a lane's incidents in time, Up
 * and Down move to the next lane at its nearest incident; each reads "<service> <start>: <duration>".
 */
export function IncidentLanes({ data, className, ...props }: IncidentLanesProps) {
  return (
    <ChartRoot
      model={data}
      crossBy='order'
      readout='point'
      positioning={{ placement: 'top', gutter: 8 }}
      {...props}
      className={cn(lanesClasses, className)}
    />
  );
}
IncidentLanes.displayName = 'IncidentLanes';
