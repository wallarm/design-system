import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

export const tabsTriggerVariants = cva(
  cn(
    // Layout & positioning
    'relative inline-flex items-center justify-center',
    // Background & colors
    'rounded-lg bg-transparent',

    // Border
    'border-b-1 border-transparent',

    // Behavior
    'cursor-pointer transition-[color,background-color,box-shadow,opacity] duration-hover',
    // Also wins when a ButtonBase target is composed through asChild.
    'active:not-disabled:scale-none [&::before]:duration-hover',
    // Typography
    'font-sans font-medium whitespace-nowrap text-text-secondary',

    // States ---- selected
    'not-data-disabled:data-selected:text-text-primary',

    // States ---- hover
    'not-data-disabled:hover:bg-states-primary-hover not-data-disabled:not-data-selected:hover:text-text-primary',

    // States ---- active
    'not-data-disabled:active:bg-states-primary-pressed',
    'not-data-disabled:not-data-selected:active:text-text-secondary',

    // States ---- focused
    'focus-visible:bg-states-primary-hover focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:outline-none',
    'data-[focus=true]:bg-bg-primary data-[focus=true]:text-text-primary data-[focus=true]:outline-none',

    // States ---- disabled
    'disabled:cursor-not-allowed disabled:opacity-50',
  ),
  {
    variants: {
      size: {
        medium: cn(
          // Sizing
          'h-32',
          // Spacing
          'mt-4 mb-6 gap-6 px-8 py-6',
          // Typography
          'text-sm',
        ),
        small: cn(
          // Sizing
          'h-24',
          // Spacing
          'mt-4 mb-4 gap-4 px-6 py-4',
          // Typography
          'text-xs',
        ),
      },
    },
    defaultVariants: {
      size: 'medium',
    },
  },
);

export const tabsListVariants = cva(
  [
    // Layout & positioning
    'relative flex items-center',
    // Spacing
    'px-24 gap-4',
  ].join(' '),
  {
    variants: {
      size: {
        medium: '',
        small: '',
      },
    },
    defaultVariants: {
      size: 'medium',
    },
  },
);

export const tabsListIndicatorVariants = cva(
  cn(
    // Positioning
    'bottom-[-1px]',
    // Sizing
    'h-2',
    'left-(--left)',
    'w-(--width)',
    // Zag owns the inline transition; customize its timing through these variables.
    '[--transition-duration:var(--transition-duration-panel)] [--transition-timing-function:var(--ease-panel)]',
    'motion-reduce:[--transition-duration:0ms]',
  ),
  {
    variants: {
      variant: {
        default: 'bg-border-strong-brand',
        grayscale: 'bg-border-strong-primary',
      },
    },
  },
);
