import type { ComponentProps } from 'react';
import { MenuItem, useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { itemClasses } from './classes';

export type ContextMenuItemProps = ComponentProps<typeof MenuItem>;

export function ContextMenuItem({ className, ...props }: ContextMenuItemProps) {
  return (
    <MenuItem
      data-testid={useTestId(`item-${props.value}`)}
      {...props}
      className={cn(itemClasses, className)}
    />
  );
}
ContextMenuItem.displayName = 'ContextMenuItem';
