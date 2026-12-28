import type { ReactElement } from 'react';

import {
  dialogContentClassNames,
  dialogPositionerClassNames,
} from '../../../components/Dialog/classes';
import { drawerPositionerVariants } from '../../../components/Drawer/classes';
import { cn } from '../../../utils/cn';
import { PanelContent, type PanelContentProps } from '../Drawer/lib/PanelContent';

export type DialogContentProps = PanelContentProps;

const POSITIONER = cn(drawerPositionerVariants({ isResizing: false }), dialogPositionerClassNames);

/**
 * The dialog: portaled with its backdrop and a centering positioner, entering from the centre. A
 * consumer `data-testid` wins over `--content` (O1); its `data-slot` is `dialog-content`.
 */
export const DialogContent = (props: DialogContentProps): ReactElement | null => (
  <PanelContent
    {...props}
    positionerClassName={POSITIONER}
    contentClassName={dialogContentClassNames}
  />
);

DialogContent.displayName = 'DialogContent';
