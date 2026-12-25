import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

export const commandContentVariants = cva(
  cn(
    'max-h-[70vh] w-[560px]',
    'bg-bg-surface-2',
    'rounded-12',
    'shadow-xl',
    'border border-border-primary-light',
    'overflow-hidden',
    'flex flex-col',
    'outline-none',
    'origin-center motion-dialog',
    '[--ds-motion-enter:var(--transition-duration-popup)] [--ds-motion-exit:var(--transition-duration-popup-exit)]',
    'motion-safe:[--ds-motion-scale:.97]',
  ),
);

export const commandInputVariants = cva(
  cn('flex items-center gap-12 px-16', 'border-b border-border-primary-light'),
);

export const commandItemVariants = cva(
  cn(
    'flex w-full items-center gap-8',
    'rounded-6 px-8 py-6',
    'cursor-pointer text-left no-underline',
    'transition-colors',
  ),
  {
    variants: {
      active: {
        true: 'bg-states-primary-hover',
        false: 'hover:bg-states-primary-hover',
      },
      disabled: {
        true: 'cursor-not-allowed opacity-50',
        false: '',
      },
    },
    defaultVariants: {
      active: false,
      disabled: false,
    },
  },
);

export const commandBodyVariants = cva(
  cn(
    'scrollbar-none min-h-0 flex-1 scroll-fade overflow-y-auto overscroll-contain px-8 py-8 scroll-fade-12',
  ),
);

export const commandGroupLabelVariants = cva(cn('px-8 pt-8 pb-2'));

export const commandFooterVariants = cva(
  cn('flex items-center gap-16 px-16 py-8', 'border-t border-border-primary-light'),
);
