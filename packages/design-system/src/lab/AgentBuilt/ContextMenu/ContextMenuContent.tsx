import type { ComponentProps } from 'react';
import { MenuContent, MenuPositioner, Portal } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { contentClasses } from './classes';

export type ContextMenuContentProps = ComponentProps<typeof MenuContent>;

/** The menu panel, in a portal. Inside a `ContextMenuSub` it is the submenu's panel. */
export function ContextMenuContent({ className, ...props }: ContextMenuContentProps) {
  return (
    <Portal>
      <MenuPositioner>
        <MenuContent {...props} className={cn(contentClasses, className)} />
      </MenuPositioner>
    </Portal>
  );
}
ContextMenuContent.displayName = 'ContextMenuContent';
