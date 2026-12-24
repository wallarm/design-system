import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { radialMenuClasses } from './classes';
import { RadialMenuParts } from './parts';

export type RadialMenuProps = ComponentProps<typeof RadialMenuParts.Root>;

export function RadialMenu({ className, ...props }: RadialMenuProps) {
  return <RadialMenuParts.Root {...props} className={cn(radialMenuClasses, className)} />;
}
RadialMenu.displayName = 'RadialMenu';
