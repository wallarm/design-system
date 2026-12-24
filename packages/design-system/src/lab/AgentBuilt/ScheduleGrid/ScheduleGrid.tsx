import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { scheduleGridClasses } from './classes';
import { ScheduleGridParts } from './parts';

export type ScheduleGridProps = ComponentProps<typeof ScheduleGridParts.Root>;

export function ScheduleGrid({ className, ...props }: ScheduleGridProps) {
  return <ScheduleGridParts.Root {...props} className={cn(scheduleGridClasses, className)} />;
}
ScheduleGrid.displayName = 'ScheduleGrid';
