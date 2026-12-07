import type { ComponentProps } from 'react';
import { MenuSeparator } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { separatorClasses } from './classes';

export type ContextMenuSeparatorProps = ComponentProps<typeof MenuSeparator>;

export function ContextMenuSeparator({ className, ...props }: ContextMenuSeparatorProps) {
  return <MenuSeparator {...props} className={cn(separatorClasses, className)} />;
}
ContextMenuSeparator.displayName = 'ContextMenuSeparator';
