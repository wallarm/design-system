import type { ReactElement } from 'react';
import { drawerPositionerVariants } from '../../components/Drawer/classes';
import { cn } from '../../utils/cn';
import { PanelContent, type PanelContentProps } from '../Drawer/internal/PanelContent';

export type DialogContentProps = PanelContentProps;

// components/Dialog/DialogPositioner.tsx.
const POSITIONER = cn(
  drawerPositionerVariants({ isResizing: false }),
  'fixed inset-0',
  'flex flex-col justify-center items-center p-32',
  'h-full min-h-0',
);

// components/Dialog/DialogContent.tsx, after the shared panel classes.
const CONTENT = cn(
  'flex flex-col min-h-0',
  'slide-in-from-bottom-[25%] slide-out-to-bottom-[25%]',
  'origin-top',
  // Pushed back while a nested Dialog is open (a nested Drawer does not count)
  'data-[has-nested-same]:scale-[calc(var(--dialog-pushed-back-scale)-(var(--nested-same-kind-count)*var(--dialog-pushed-back-ratio)))]',
  'data-[has-nested-same]:-translate-y-[calc((var(--dialog-pushed-back-offset)/(var(--dialog-pushed-back-scale)-(var(--nested-same-kind-count)*var(--dialog-pushed-back-ratio))))*var(--nested-same-kind-count))]',
  // Header
  '**:data-[slot=drawer-header]:pt-20 **:data-[slot=drawer-header]:pb-16 **:data-[slot=drawer-header]:px-24',
);

/**
 * The dialog: portaled with its backdrop and a centering positioner, sliding up from 25 %. A
 * consumer `data-testid` wins over `--content` (O1); its `data-slot` is `dialog-content`.
 */
export const DialogContent = (props: DialogContentProps): ReactElement | null => (
  <PanelContent {...props} positionerClassName={POSITIONER} contentClassName={CONTENT} />
);

DialogContent.displayName = 'DialogContent';
