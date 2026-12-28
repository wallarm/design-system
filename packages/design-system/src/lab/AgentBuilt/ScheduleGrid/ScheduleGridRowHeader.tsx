import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { scheduleGridRowHeaderClasses } from './classes';
import { ScheduleGridParts } from './parts';

export type ScheduleGridRowHeaderProps = ComponentProps<typeof ScheduleGridParts.RowHeader>;

export function ScheduleGridRowHeader({ className, ...props }: ScheduleGridRowHeaderProps) {
  const testId = useTestId(`row-header-${props.value}`);
  return (
    <ScheduleGridParts.RowHeader
      data-testid={testId}
      {...props}
      className={cn(scheduleGridRowHeaderClasses, className)}
    />
  );
}
ScheduleGridRowHeader.displayName = 'ScheduleGridRowHeader';
