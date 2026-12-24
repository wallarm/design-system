import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { FIELD_TRANSITION } from '../Input/fieldTransition';

// `display` is the large size for a code step that is the whole screen (sign-up verification).
// Below `sm` it steps down a notch so six cells in pairs still fit a 375px phone.
export const otpInputGroupVariants = cva('flex items-center shadow-xs', {
  variants: {
    size: {
      default: 'rounded-8',
      display: 'rounded-10 sm:rounded-12',
    },
  },
  defaultVariants: { size: 'default' },
});

const otpInputCellBaseClassName = cn(
  // Layout
  'bg-component-input-bg',
  // Typography
  'text-center text-text-primary uppercase',
  // Border
  'border border-border-primary outline-none',
  // Collapse borders between adjacent cells
  '[&:not(:first-child)]:-ml-px',
  // Transition
  FIELD_TRANSITION,
  // Hover (non-disabled, non-focused, non-invalid)
  '[&:not([data-disabled]):not(:focus):not([data-invalid])]:hover:relative',
  '[&:not([data-disabled]):not(:focus):not([data-invalid])]:hover:z-10',
  '[&:not([data-disabled]):not(:focus):not([data-invalid])]:hover:border-component-border-input-hover',
  // Focus (non-disabled, non-invalid)
  '[&:not([data-disabled]):not([data-invalid])]:focus:relative',
  '[&:not([data-disabled]):not([data-invalid])]:focus:z-15',
  '[&:not([data-disabled]):not([data-invalid])]:focus:border-border-strong-primary',
  '[&:not([data-disabled]):not([data-invalid])]:focus:ring-3',
  '[&:not([data-disabled]):not([data-invalid])]:focus:ring-focus-primary',
  // Invalid
  'data-invalid:border-border-strong-danger',
  '[&[data-invalid]:not([data-disabled])]:focus:relative',
  '[&[data-invalid]:not([data-disabled])]:focus:z-10',
  '[&[data-invalid]:not([data-disabled])]:focus:ring-3',
  '[&[data-invalid]:not([data-disabled])]:focus:ring-focus-destructive',
  // Disabled
  'data-disabled:cursor-not-allowed data-disabled:opacity-50',
);

export const otpInputCellVariants = cva(otpInputCellBaseClassName, {
  variants: {
    // Size, typography and the rounded corners on group edges
    size: {
      default: 'h-36 w-32 font-mono text-sm first:rounded-l-8 last:rounded-r-8',
      display:
        'h-48 w-40 font-mono text-xl tracking-normal first:rounded-l-10 last:rounded-r-10 sm:h-56 sm:w-48 sm:text-2xl sm:first:rounded-l-12 sm:last:rounded-r-12',
    },
  },
  defaultVariants: { size: 'default' },
});

export const otpInputControlVariants = cva('flex items-center', {
  variants: {
    size: {
      default: 'gap-8',
      display: 'gap-8 sm:gap-12',
    },
  },
  defaultVariants: { size: 'default' },
});

export const otpInputSeparatorVariants = cva('shrink-0 text-text-secondary select-none', {
  variants: {
    size: {
      default: 'text-sm',
      display: 'text-base tracking-normal sm:text-xl',
    },
  },
  defaultVariants: { size: 'default' },
});
