export const overlayClassNames = [
  'fixed inset-0',
  'data-[state=open]:animate-in data-[state=open]:fade-in-0',
  'data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
  'transition-opacity duration-200',
  'backdrop-blur-xs bg-component-dialog-overlay',
  'z-[calc(var(--drawer-overlay-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
].join(' ');
