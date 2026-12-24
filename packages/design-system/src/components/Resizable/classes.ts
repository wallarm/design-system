import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

/** Brand bar shared by split panels and navigation resizing. Geometry belongs to the host. */
export const resizeHandleBarVariants = cva(
  'before:rounded-full before:bg-bg-fill-brand before:opacity-0 before:transition-opacity before:duration-hover before:ease-out before:content-[""] hover:before:opacity-100 focus-visible:before:opacity-100',
);

export const resizableHandleVariants = cva(
  cn(
    resizeHandleBarVariants(),
    'relative',
    'flex items-center justify-center',
    'outline-none',

    // Visible 1px line (light gray, always visible)
    'bg-border-primary',

    // Thicker brand bar via before: pseudo (shown on hover/active)
    'before:absolute',

    // Invisible hit area via after: pseudo
    'after:absolute after:content-[""]',
    'after:z-10',

    // Show brand bar on hover / active / focus
    'data-[separator=active]:before:opacity-100',

    // Focus ring
    'focus-visible:ring-2 focus-visible:ring-focus-primary focus-visible:ring-offset-0',
  ),
  {
    variants: {
      orientation: {
        horizontal: cn(
          'w-px',
          'cursor-col-resize',
          'before:inset-y-0 before:w-3',
          'after:-inset-x-6 after:inset-y-0',
        ),
        vertical: cn(
          'h-px',
          'cursor-row-resize',
          'before:inset-x-0 before:h-3',
          'after:inset-x-0 after:-inset-y-6',
        ),
      },
    },
    defaultVariants: {
      orientation: 'horizontal',
    },
  },
);
