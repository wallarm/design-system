import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { rowClasses } from './classes';
import { ActivityHeatmapParts } from './parts';

export type ActivityHeatmapRowProps = ComponentProps<typeof ActivityHeatmapParts.Row>;

export function ActivityHeatmapRow({ className, ...props }: ActivityHeatmapRowProps) {
  const testId = useTestId(`row-${props.value}`);
  return (
    <ActivityHeatmapParts.Row
      data-testid={testId}
      {...props}
      className={cn(rowClasses, className)}
    />
  );
}
ActivityHeatmapRow.displayName = 'ActivityHeatmapRow';
