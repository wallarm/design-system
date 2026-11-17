// Shared looks of the UI SDK canvas examples, mapped to DS tokens.
/** A board, map or dots surface: 320 × 224, a dot grid, grab cursor (UI SDK's behaviors.css, in DS tokens). */
export const surfaceClass =
  'relative box-border h-224 w-320 max-w-full touch-none overflow-hidden rounded-10 bg-bg-surface-1 bg-[radial-gradient(var(--color-border-primary-light)_1px,transparent_1px)] bg-size-[16px_16px] shadow-sm cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
export const noteClass =
  'absolute box-border w-128 rounded-8 bg-bg-surface-1 p-8 text-sm text-text-primary shadow-sm';
export const buttonClass =
  'inline-flex h-28 min-w-28 items-center justify-center gap-4 rounded-8 border border-border-primary bg-bg-surface-1 px-8 text-sm text-text-primary hover:bg-bg-surface-2 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
