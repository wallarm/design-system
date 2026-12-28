import type { ComponentProps } from 'react';

import { Portal } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { radialMenuContentClasses } from './classes';
import { RadialMenuParts } from './parts';

export type RadialMenuContentProps = ComponentProps<typeof RadialMenuParts.Content>;

export function RadialMenuContent({ className, ...props }: RadialMenuContentProps) {
  return (
    <Portal>
      <RadialMenuParts.Content {...props} className={cn(radialMenuContentClasses, className)} />
    </Portal>
  );
}
RadialMenuContent.displayName = 'RadialMenuContent';
