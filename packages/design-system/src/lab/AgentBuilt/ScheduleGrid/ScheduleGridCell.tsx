import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { scheduleGridCellClasses } from './classes';
import { ScheduleGridParts } from './parts';

export type ScheduleGridCellProps = ComponentProps<typeof ScheduleGridParts.Cell>;

export function ScheduleGridCell({ className, ...props }: ScheduleGridCellProps) {
  const testId = useTestId(`cell-${props.value}`);
  return (
    <ScheduleGridParts.Cell
      data-testid={testId}
      {...props}
      className={cn(scheduleGridCellClasses, className)}
    />
  );
}
ScheduleGridCell.displayName = 'ScheduleGridCell';
