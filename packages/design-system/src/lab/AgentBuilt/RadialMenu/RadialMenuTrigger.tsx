import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { radialMenuTriggerClasses } from './classes';
import { RadialMenuParts } from './parts';

export type RadialMenuTriggerProps = ComponentProps<typeof RadialMenuParts.Trigger>;

export function RadialMenuTrigger({ className, ...props }: RadialMenuTriggerProps) {
  return <RadialMenuParts.Trigger {...props} className={cn(radialMenuTriggerClasses, className)} />;
}
RadialMenuTrigger.displayName = 'RadialMenuTrigger';
