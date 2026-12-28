import type { ComponentProps } from 'react';

import { ChartEmpty } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { emptyClasses } from './classes';

export type DataChartEmptyProps = ComponentProps<typeof ChartEmpty>;

/** What shows with no data or while loading: give it the words. */
export function DataChartEmpty({ className, ...props }: DataChartEmptyProps) {
  return <ChartEmpty {...props} className={cn(emptyClasses, className)} />;
}
DataChartEmpty.displayName = 'DataChartEmpty';
