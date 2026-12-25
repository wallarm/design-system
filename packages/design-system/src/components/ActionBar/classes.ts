import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

/** Short-travel sheet motion shared by bottom bars and the feedback card. */
export const actionBarMotionClasses = cn(
  'motion-sheet [--motion-sheet-opacity:0] [--motion-sheet-y:8px]',
  '[--motion-sheet-enter:var(--transition-duration-overlay)] [--motion-sheet-exit:var(--transition-duration-popup-exit)]',
  // Keep Selection's individual horizontal translate fixed, including on WebKit entry.
  '[transition-property:opacity,transform]',
);

/**
 * Visual surface shared between the page-level Selection bulk bar and the
 * Table action bar: background, rounded corners, padding, and the
 * `data-[state=open|closed]` enter/exit animation pair. Consumers compose
 * this onto whatever element acts as the bar's outer container — a plain
 * `<div>` (when driven by `Presence`) or a `Popover.Content`.
 */
export const actionBarSurfaceClasses = cn(
  // Surface
  'rounded-16 bg-component-toast-bg shadow-lg',
  'py-8 pr-8 pl-12',
  actionBarMotionClasses,
);

export const actionBarSurfaceVariants = cva(
  cn(
    'flex w-fit flex-nowrap items-center gap-16',
    actionBarSurfaceClasses,
    '[&_button]:shrink-0 [&_button]:whitespace-nowrap',
  ),
  {
    variants: {
      placement: {
        absolute: 'absolute bottom-12 left-1/2 z-[200] max-w-[calc(100%-48px)] -translate-x-1/2',
        floating: 'fixed bottom-32 left-1/2 z-[200] max-w-[calc(100vw-32px)] -translate-x-1/2',
      },
    },
  },
);
