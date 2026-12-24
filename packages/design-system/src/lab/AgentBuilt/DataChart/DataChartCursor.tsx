import type { ComponentProps } from 'react';

import { ChartCursor } from '@wallarm-org/behaviors/react';

import { chartCursorClasses, cn } from '../../../recipes';

export type DataChartCursorProps = ComponentProps<typeof ChartCursor>;

/** The hairline at the active point's x, while a point is active. Put it before the marks. */
export function DataChartCursor({ className, ...props }: DataChartCursorProps) {
  return <ChartCursor {...props} className={cn(chartCursorClasses, className)} />;
}
DataChartCursor.displayName = 'DataChartCursor';
