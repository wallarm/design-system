// A dialog is the Drawer panel centred on the page: each string follows the Drawer recipe,
// `cn(drawerPositionerVariants({ isResizing: false }), dialogPositionerClassNames)` and
// `cn(drawerContentVariants({ isResizing: false }), dialogContentClassNames)`.

export const dialogPositionerClassNames =
  'fixed inset-0 flex flex-col justify-center items-center p-32 h-full min-h-0';

export const dialogContentClassNames = [
  'flex flex-col min-h-0',
  'motion-dialog origin-center',

  // Compensate for the centered origin so nesting preserves the top-origin position.
  '[--ds-push-scale:calc(var(--dialog-pushed-back-scale)-var(--nested-same-kind-count)*var(--dialog-pushed-back-ratio))]',
  'motion-safe:data-[has-nested-same]:scale-(--ds-push-scale)',
  'motion-safe:data-[has-nested-same]:translate-y-[calc(-1*var(--dialog-pushed-back-offset)/var(--ds-push-scale)*var(--nested-same-kind-count)-(1-var(--ds-push-scale))*50%)]',

  // Header
  '**:data-[slot=drawer-header]:pt-20 **:data-[slot=drawer-header]:pb-16 **:data-[slot=drawer-header]:px-24',
].join(' ');
