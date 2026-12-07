import type { ComponentProps } from 'react';
import { MenuContextTrigger, useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { areaClasses } from './classes';

export type ContextMenuAreaProps = ComponentProps<typeof MenuContextTrigger>;

/** The area a right click, long press, Shift+F10 or the menu key opens the menu on. Name it with `aria-label`. */
export function ContextMenuArea({ className, ...props }: ContextMenuAreaProps) {
  return (
    <MenuContextTrigger
      role='group'
      tabIndex={0}
      data-testid={useTestId()}
      {...props}
      className={cn(areaClasses, className)}
    />
  );
}
ContextMenuArea.displayName = 'ContextMenuArea';
