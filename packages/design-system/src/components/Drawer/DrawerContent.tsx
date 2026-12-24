import type { CSSProperties, FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { Dialog } from '@ark-ui/react/dialog';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { drawerContentVariants } from './classes';
import { useDrawerContext } from './DrawerContext';
import { useNestedSameKindCount } from './DrawerNestingContext';
import { DrawerOverlay } from './DrawerOverlay';
import { DrawerPortal } from './DrawerPortal';
import { DrawerPositioner } from './DrawerPositioner';
import { DrawerAncestorIdsProvider } from './DrawerRoot';

/**
 * `id` is omitted: the dialog machine owns the content id (`ids.content` in DrawerRoot), which
 * wires the trigger's `aria-controls`, nesting and non-modal focus return.
 */
export interface DrawerContentProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'id'
> {
  children: ReactNode;
  asChild?: boolean;
  ref?: Ref<HTMLDivElement>;
}

export const DrawerContent: FC<DrawerContentProps> = ({
  children,
  asChild,
  ref,
  className,
  style,
  ...rest
}) => {
  const testId = useTestId('content');
  const { width, isResizing, overlay } = useDrawerContext();
  const nestedSameKindCount = useNestedSameKindCount();

  return (
    <DrawerPortal>
      {overlay && <DrawerOverlay />}

      <DrawerPositioner isResizing={isResizing}>
        <Dialog.Content
          {...rest}
          ref={ref}
          data-testid={testId}
          // Pushed-back is keyed on the DS-owned same-kind attribute, not
          // zag's data-has-nested — zag can't tell a nested Drawer from a
          // nested Dialog (both are dialog machines), see DrawerNestingContext.
          data-has-nested-same={nestedSameKindCount > 0 ? '' : undefined}
          className={cn(
            drawerContentVariants({ isResizing }),
            'h-full',
            'motion-sheet [--motion-sheet-x:100%]',
            'origin-left',

            'motion-safe:data-[has-nested-same]:scale-[calc(var(--drawer-pushed-back-scale)-(var(--nested-same-kind-count)*var(--drawer-pushed-back-ratio)))]',
            'motion-safe:data-[has-nested-same]:-translate-x-[calc((var(--drawer-pushed-back-offset)/(var(--drawer-pushed-back-scale)-(var(--nested-same-kind-count)*var(--drawer-pushed-back-ratio))))*var(--nested-same-kind-count))]',
            className,
          )}
          style={
            { ...style, width, '--nested-same-kind-count': nestedSameKindCount } as CSSProperties
          }
          asChild={asChild}
        >
          <DrawerAncestorIdsProvider>{children}</DrawerAncestorIdsProvider>
        </Dialog.Content>
      </DrawerPositioner>
    </DrawerPortal>
  );
};

DrawerContent.displayName = 'DrawerContent';
