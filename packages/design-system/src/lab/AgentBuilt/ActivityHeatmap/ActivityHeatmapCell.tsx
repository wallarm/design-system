import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { cellClasses } from './classes';
import { ActivityHeatmapParts } from './parts';

export type ActivityHeatmapCellProps = ComponentProps<typeof ActivityHeatmapParts.Cell>;

export function ActivityHeatmapCell({ className, ...props }: ActivityHeatmapCellProps) {
  const testId = useTestId(`cell-${props.value}`);
  return (
    <ActivityHeatmapParts.Cell
      data-testid={testId}
      {...props}
      className={cn(cellClasses, className)}
    />
  );
}
ActivityHeatmapCell.displayName = 'ActivityHeatmapCell';
