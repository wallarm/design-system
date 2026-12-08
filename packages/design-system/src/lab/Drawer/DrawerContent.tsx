import type { ReactElement } from 'react';
import { drawerPositionerVariants } from '../../components/Drawer/classes';
import { cn } from '../../utils/cn';
import { PanelContent, type PanelContentProps } from './internal/PanelContent';
import { usePanel } from './internal/PanelContext';
import { useDrawerResize } from './internal/ResizeContext';

export type DrawerContentProps = PanelContentProps;

// components/Drawer/DrawerContent.tsx, after the shared panel classes.
const CONTENT = cn(
  'h-full',
  'slide-in-from-right-[25%] slide-out-to-right-[25%]',
  'origin-left',
  // Pushed back while a nested Drawer is open (a nested Dialog does not count)
  'data-[has-nested-same]:scale-[calc(var(--drawer-pushed-back-scale)-(var(--nested-same-kind-count)*var(--drawer-pushed-back-ratio)))]',
  'data-[has-nested-same]:-translate-x-[calc((var(--drawer-pushed-back-offset)/(var(--drawer-pushed-back-scale)-(var(--nested-same-kind-count)*var(--drawer-pushed-back-ratio))))*var(--nested-same-kind-count))]',
);

/**
 * The drawer: portaled with its backdrop and a right-aligned positioner (DrawerPositioner), sliding
 * in from 25 % (CSS: the kernel `drawer` with `motion='css'`). While the handle drags, the content
 * has `data-resizing` and no transition, and the positioner `transition-transform` (DS). A consumer `data-testid` wins over `--content` (O1); its
 * `data-slot` is `drawer-content` (O5 of the recon).
 */
export const DrawerContent = (props: DrawerContentProps): ReactElement | null => {
  const { modal } = usePanel();
  const { resizing } = useDrawerResize();
  return (
    <PanelContent
      {...props}
      data-resizing={resizing || undefined}
      positionerClassName={cn(
        drawerPositionerVariants({ isResizing: resizing }),
        'fixed right-0 left-0 top-0 bottom-0',
        'justify-end  p-8',
        !modal && 'pointer-events-none [&>*]:pointer-events-auto',
      )}
      contentClassName={cn(resizing && 'transition-none', CONTENT)}
    />
  );
};

DrawerContent.displayName = 'DrawerContent';
