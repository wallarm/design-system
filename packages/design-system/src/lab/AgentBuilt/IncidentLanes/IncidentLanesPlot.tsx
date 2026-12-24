import type { ComponentProps } from 'react';

import { ChartPlot, ChartSurface } from '@wallarm-org/behaviors/react';

import { chartPlotClasses, chartSurfaceClasses, cn } from '../../../recipes';
import { rangeLayout } from './rangeLayout';

export type IncidentLanesPlotProps = Omit<ComponentProps<typeof ChartPlot>, 'layout'>;

/** The plot: the tab stop and pointer surface, the lanes laid out by `rangeLayout`. */
export function IncidentLanesPlot({ className, children, ...props }: IncidentLanesPlotProps) {
  return (
    <ChartPlot {...props} layout={rangeLayout} className={cn(chartPlotClasses, 'h-200', className)}>
      <ChartSurface className={chartSurfaceClasses}>{children}</ChartSurface>
    </ChartPlot>
  );
}
IncidentLanesPlot.displayName = 'IncidentLanesPlot';
