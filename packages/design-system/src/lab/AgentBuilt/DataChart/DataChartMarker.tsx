import type { ComponentProps } from 'react';

import { ChartMarker } from '@wallarm-org/behaviors/react';

import { chartMarkerClasses, cn } from '../../../recipes';

export type DataChartMarkerProps = ComponentProps<typeof ChartMarker>;

/** A ring on the active point of a line. Put it after the lines. */
export function DataChartMarker({ className, ...props }: DataChartMarkerProps) {
  return <ChartMarker {...props} className={cn(chartMarkerClasses, className)} />;
}
DataChartMarker.displayName = 'DataChartMarker';
