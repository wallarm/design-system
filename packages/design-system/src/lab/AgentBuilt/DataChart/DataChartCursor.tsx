import type { ComponentProps } from 'react';
import { ChartCursor } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { cursorClasses } from './classes';

export type DataChartCursorProps = ComponentProps<typeof ChartCursor>;

/** The hairline at the active column, while a point is active. Put it in the plot. */
export function DataChartCursor({ className, ...props }: DataChartCursorProps) {
  return <ChartCursor {...props} className={cn(cursorClasses, className)} />;
}
DataChartCursor.displayName = 'DataChartCursor';
