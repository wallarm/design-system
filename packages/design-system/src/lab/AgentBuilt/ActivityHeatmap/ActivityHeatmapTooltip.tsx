import type { ComponentProps } from 'react';

import { Portal, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { tooltipClasses } from './classes';
import { ActivityHeatmapParts } from './parts';

export type ActivityHeatmapTooltipProps = ComponentProps<typeof ActivityHeatmapParts.Tooltip>;

/** Shows the hovered or focused cell's name; children replace it. */
export function ActivityHeatmapTooltip({
  className,
  children,
  ...props
}: ActivityHeatmapTooltipProps) {
  const testId = useTestId('tooltip');
  const label = ActivityHeatmapParts.useRoot(state => state.activeLabel);
  return (
    <Portal>
      <ActivityHeatmapParts.Tooltip
        data-testid={testId}
        {...props}
        className={cn(tooltipClasses, className)}
      >
        {children ?? label}
      </ActivityHeatmapParts.Tooltip>
    </Portal>
  );
}
ActivityHeatmapTooltip.displayName = 'ActivityHeatmapTooltip';
