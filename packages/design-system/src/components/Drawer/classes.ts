import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

export const drawerContentVariants = cva(
  cn(
    'relative',
    'bg-bg-surface-2',
    'border border-border-primary-light',
    'rounded-12',
    'shadow-xl',
    'flex flex-col',
    'overflow-visible',
    'outline-none',

    // Body content paddings
    '**:data-[slot=drawer-scroll-area-content]:pb-24',
    'has-data-[slot=drawer-footer]:**:data-[slot=drawer-scroll-area-content]:pb-8',
    // Content top padding for prevent outline/borders cutting against the scroll viewport's edge
    '**:data-[slot=drawer-scroll-area-content]:pt-8',
  ),
  {
    variants: {
      isResizing: {
        true: 'transition-none',
      },
    },
  },
);

export const drawerPositionerVariants = cva(
  cn(
    'flex w-full',
    'z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]',
  ),
  {
    variants: {
      isResizing: {
        true: '',
      },
    },
  },
);
