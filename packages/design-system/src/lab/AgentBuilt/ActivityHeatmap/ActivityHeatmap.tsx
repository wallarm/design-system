import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { heatmapClasses } from './classes';
import { ActivityHeatmapParts } from './parts';

export type ActivityHeatmapProps = ComponentProps<typeof ActivityHeatmapParts.Root>;

export function ActivityHeatmap({ className, ...props }: ActivityHeatmapProps) {
  return <ActivityHeatmapParts.Root {...props} className={cn(heatmapClasses, className)} />;
}
ActivityHeatmap.displayName = 'ActivityHeatmap';
