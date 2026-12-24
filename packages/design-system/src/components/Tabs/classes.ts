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
    // Shadows & borders
    'border-b-1 border-border-primary-light',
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

export const tabsListScrollAreaClassNames = cn(
  // Overflow & scrolling
  'overflow-x-auto scroll-smooth motion-reduce:scroll-auto',
  // Hide scrollbar
  '[&::-webkit-scrollbar]:hidden',
  '[-ms-overflow-style:none]',
  '[scrollbar-width:none]',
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

export const tabsScrollButtonVariants = cva(
  [
    // Layout & positioning
    'absolute top-0 bottom-0',
    // Flexbox
    'flex items-center justify-center',
    // Sizing: TABS_SCROLL_BUTTON_WIDTH (constants.ts), literal so Tailwind sees it
    'w-32',
    // Colors & backgrounds
    'bg-white',
    // Shadows & borders
    'shadow-[0_-1px_0_0_inset_var(--color-slate-200)]',
    // Transitions & animations
    'transition-opacity duration-fade motion-reduce:transition-none',
    // Interactions
    'cursor-pointer',
    // Z-index
    'z-11',
  ].join(' '),
  {
    variants: {
      side: {
        left: [
          // Layout & positioning
          'left-0',
        ].join(' '),
        right: [
          // Layout & positioning
          'right-0',
        ].join(' '),
      },
      visible: {
        true: [
          // Visibility
          'opacity-100',
          // Interactions
          'pointer-events-auto',
        ].join(' '),
        false: [
          // Visibility
          'opacity-0',
          // Interactions
          'pointer-events-none',
        ].join(' '),
      },
    },
  },
);

export const tabsScrollGradientVariants = cva(
  cn(
    // Layout & positioning
    'absolute top-0 bottom-2',
    // Sizing
    'w-8',
    // Colors & backgrounds
    'bg-gradient-to-r from-white to-transparent',
    // Interactions
    'pointer-events-none',
    // Z-index
    'z-10',
  ),
  {
    variants: {
      side: {
        left: 'right-[-8px] bg-gradient-to-r',
        right: 'left-[-8px] bg-gradient-to-l',
      },
    },
  },
);
