export const overlayClassNames = [
  'fixed inset-0',
  'motion-scrim',
  'backdrop-blur-xs bg-component-dialog-overlay',
  'z-[calc(var(--drawer-overlay-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
].join(' ');
