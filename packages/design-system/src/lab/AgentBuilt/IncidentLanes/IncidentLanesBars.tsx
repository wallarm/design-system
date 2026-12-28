import type { ComponentProps } from 'react';

import { ChartRects, ChartRows } from '@wallarm-org/behaviors/react';

import { chartBarClasses, chartSeriesColor, cn } from '../../../recipes';

export type IncidentLanesBarsProps = Omit<ComponentProps<typeof ChartRects>, 'row' | 'group'>;

/** The incidents: a bar a range on its service's lane, in the lane's palette color. */
export function IncidentLanesBars({ className, ...props }: IncidentLanesBarsProps) {
  return (
    <ChartRows>
      {row => (
        <ChartRects
          key={row.key}
          row={row.key}
          rx={2}
          {...props}
          className={cn(chartBarClasses, chartSeriesColor(row), className)}
        />
      )}
    </ChartRows>
  );
}
IncidentLanesBars.displayName = 'IncidentLanesBars';
