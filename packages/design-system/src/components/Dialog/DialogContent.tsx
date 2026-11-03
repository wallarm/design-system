import type { CSSProperties, FC, Ref } from 'react';

import { Dialog as ArkUiDialog } from '@ark-ui/react/dialog';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import {
  DrawerAncestorIdsProvider,
  type DrawerContentProps,
  DrawerOverlay,
  DrawerPortal,
  drawerContentVariants,
  useDrawerContext,
  useNestedSameKindCount,
} from '../Drawer';
import { dialogContentClassNames } from './classes';
import { DialogPositioner } from './DialogPositioner';

type DialogContentProps = DrawerContentProps & { ref?: Ref<HTMLDivElement> };

export const DialogContent: FC<DialogContentProps> = ({
  children,
  ref,
  className,
  style,
  ...rest
}) => {
  const testId = useTestId('content');
  const { width, overlay } = useDrawerContext();
  const nestedSameKindCount = useNestedSameKindCount();

  return (
    <DrawerPortal>
      {overlay && <DrawerOverlay />}

      <DialogPositioner>
        <ArkUiDialog.Content
          {...rest}
          ref={ref}
          data-testid={testId}
          // Pushed-back is keyed on the DS-owned same-kind attribute, not
          // zag's data-has-nested — zag can't tell a nested Drawer from a
          // nested Dialog (both are dialog machines), see DrawerNestingContext.
          data-has-nested-same={nestedSameKindCount > 0 ? '' : undefined}
          className={cn(
            drawerContentVariants({ isResizing: false }),
            dialogContentClassNames,
            className,
          )}
          style={
            { ...style, width, '--nested-same-kind-count': nestedSameKindCount } as CSSProperties
          }
        >
          <DrawerAncestorIdsProvider>{children}</DrawerAncestorIdsProvider>
        </ArkUiDialog.Content>
      </DialogPositioner>
    </DrawerPortal>
  );
};

DialogContent.displayName = 'DialogContent';
