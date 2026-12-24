import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { scheduleGridRowClasses } from './classes';
import { ScheduleGridParts } from './parts';

export type ScheduleGridRowProps = ComponentProps<typeof ScheduleGridParts.Row>;

export function ScheduleGridRow({ className, ...props }: ScheduleGridRowProps) {
  const testId = useTestId(`row-${props.value}`);
  return (
    <ScheduleGridParts.Row
      data-testid={testId}
      {...props}
      className={cn(scheduleGridRowClasses, className)}
    />
  );
}
ScheduleGridRow.displayName = 'ScheduleGridRow';
