import type { ComponentProps } from 'react';
import { MenuTriggerItem } from '@wallarm-org/behaviors/react';
import { ChevronRight } from '../../../icons';
import { cn } from '../../../recipes';
import { subTriggerClasses } from './classes';

export type ContextMenuSubTriggerProps = ComponentProps<typeof MenuTriggerItem>;

export function ContextMenuSubTrigger({
  className,
  children,
  ...props
}: ContextMenuSubTriggerProps) {
  return (
    <MenuTriggerItem {...props} className={cn(subTriggerClasses, className)}>
      {children}
      <ChevronRight className='text-icon-secondary rtl:rotate-180' />
    </MenuTriggerItem>
  );
}
ContextMenuSubTrigger.displayName = 'ContextMenuSubTrigger';
