import type { ComponentProps } from 'react';
import { MenuRoot, useTestId } from '@wallarm-org/behaviors/react';

export type ContextMenuSubProps = Omit<ComponentProps<typeof MenuRoot>, 'data-testid'> & {
  /** Names the submenu among its siblings; its parts' test ids derive `{testId}--sub-{value}`. */
  value: string;
};

/** A submenu: a `ContextMenuSubTrigger`, then a `ContextMenuContent`. */
export function ContextMenuSub({ value, ...props }: ContextMenuSubProps) {
  return <MenuRoot data-testid={useTestId(`sub-${value}`)} {...props} />;
}
ContextMenuSub.displayName = 'ContextMenuSub';
