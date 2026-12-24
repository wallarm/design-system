import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { radialMenuItemClasses } from './classes';
import { RadialMenuParts } from './parts';

export type RadialMenuItemProps = ComponentProps<typeof RadialMenuParts.Item>;

export function RadialMenuItem({ className, ...props }: RadialMenuItemProps) {
  const testId = useTestId(`item-${props.value}`);
  return (
    <RadialMenuParts.Item
      data-testid={testId}
      {...props}
      className={cn(radialMenuItemClasses, className)}
    />
  );
}
RadialMenuItem.displayName = 'RadialMenuItem';
