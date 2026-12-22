import type { FC } from 'react';

import { Dialog as ArkUiDialog } from '@ark-ui/react/dialog';

import { cn } from '../../utils/cn';
import { type DrawerPositionerProps, drawerPositionerVariants } from '../Drawer';
import { dialogPositionerClassNames } from './classes';

type DialogPositionerProps = Omit<DrawerPositionerProps, 'isResizing'>;

export const DialogPositioner: FC<DialogPositionerProps> = ({ children }) => (
  <ArkUiDialog.Positioner
    className={cn(drawerPositionerVariants({ isResizing: false }), dialogPositionerClassNames)}
  >
    {children}
  </ArkUiDialog.Positioner>
);

DialogPositioner.displayName = 'DialogPositioner';
