// A dialog is the Drawer panel centred on the page: each string follows the Drawer recipe,
// `cn(drawerPositionerVariants({ isResizing: false }), dialogPositionerClassNames)` and
// `cn(drawerContentVariants({ isResizing: false }), dialogContentClassNames)`.

export const dialogPositionerClassNames =
  'fixed inset-0 flex flex-col justify-center items-center p-32 h-full min-h-0';

export const dialogContentClassNames = [
  'flex flex-col min-h-0',
  'slide-in-from-bottom-[25%] slide-out-to-bottom-[25%]',
  'origin-top',

  // Animations
  'data-[has-nested-same]:scale-[calc(var(--dialog-pushed-back-scale)-(var(--nested-same-kind-count)*var(--dialog-pushed-back-ratio)))]',
  'data-[has-nested-same]:-translate-y-[calc((var(--dialog-pushed-back-offset)/(var(--dialog-pushed-back-scale)-(var(--nested-same-kind-count)*var(--dialog-pushed-back-ratio))))*var(--nested-same-kind-count))]',

  // Header
  '**:data-[slot=drawer-header]:pt-20 **:data-[slot=drawer-header]:pb-16 **:data-[slot=drawer-header]:px-24',
].join(' ');
