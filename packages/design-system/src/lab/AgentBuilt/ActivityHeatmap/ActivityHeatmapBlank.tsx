import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { blankClasses } from './classes';
import { ActivityHeatmapParts } from './parts';

export type ActivityHeatmapBlankProps = ComponentProps<typeof ActivityHeatmapParts.Blank>;

export function ActivityHeatmapBlank({ className, ...props }: ActivityHeatmapBlankProps) {
  const testId = useTestId(`blank-${props.value}`);
  return (
    <ActivityHeatmapParts.Blank
      data-testid={testId}
      {...props}
      className={cn(blankClasses, className)}
    />
  );
}
ActivityHeatmapBlank.displayName = 'ActivityHeatmapBlank';
