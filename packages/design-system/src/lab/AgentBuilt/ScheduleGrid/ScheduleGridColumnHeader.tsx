import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { scheduleGridColumnHeaderClasses } from './classes';
import { ScheduleGridParts } from './parts';

export type ScheduleGridColumnHeaderProps = ComponentProps<typeof ScheduleGridParts.ColumnHeader>;

export function ScheduleGridColumnHeader({ className, ...props }: ScheduleGridColumnHeaderProps) {
  const testId = useTestId(`column-header-${props.value}`);
  return (
    <ScheduleGridParts.ColumnHeader
      data-testid={testId}
      {...props}
      className={cn(scheduleGridColumnHeaderClasses, className)}
    />
  );
}
ScheduleGridColumnHeader.displayName = 'ScheduleGridColumnHeader';
