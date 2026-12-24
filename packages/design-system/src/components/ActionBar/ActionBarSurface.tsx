import { type ComponentPropsWithoutRef, type FC, type Ref, useEffect, useRef } from 'react';

import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { Toolbar } from '../Toolbar';
import { ActionBarContext, type ActionBarContextValue } from './ActionBarContext';
import { actionBarSurfaceVariants } from './classes';

export type ActionBarPlacement = 'floating' | 'absolute';
export interface ActionBarSurfaceProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'role'>, TestableProps, ActionBarContextValue {
  open: boolean;
  placement?: ActionBarPlacement;
  ref?: Ref<HTMLDivElement>;
}

export const ActionBarSurface: FC<ActionBarSurfaceProps> = ({
  count,
  onClear,
  onSelectAll,
  allSelected,
  open,
  placement,
  ref,
  className,
  children,
  onFocus,
  'aria-label': ariaLabel = 'Bulk actions',
  'data-testid': testId,
  ...rest
}) => {
  const localRef = useRef<HTMLDivElement>(null);
  const origin = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (
      !open &&
      localRef.current?.contains(document.activeElement) &&
      origin.current?.isConnected
    ) {
      origin.current.focus();
    }
  }, [open]);
  return (
    <ActionBarContext.Provider value={{ count, onClear, onSelectAll, allSelected }}>
      <TestIdProvider value={testId}>
        <Toolbar
          data-slot='action-bar'
          {...rest}
          ref={mergeRefs(localRef, ref)}
          role='toolbar'
          aria-label={ariaLabel}
          data-placement={placement}
          data-testid={testId}
          className={cn(actionBarSurfaceVariants({ placement }), className)}
          onFocus={event => {
            if (
              event.relatedTarget instanceof HTMLElement &&
              !event.currentTarget.contains(event.relatedTarget)
            ) {
              origin.current = event.relatedTarget;
            }
            onFocus?.(event);
          }}
        >
          {children}
        </Toolbar>
      </TestIdProvider>
    </ActionBarContext.Provider>
  );
};
ActionBarSurface.displayName = 'ActionBarSurface';
