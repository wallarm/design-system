import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn';

export const kbdVariants = cva(
  cn(
    'inline-flex items-center justify-center gap-1 w-fit',
    'border border-component-border-hotkey rounded-4 bg-bg-surface-2',
    'font-sans font-medium',
    'text-text-primary  text-xs',
    'pointer-events-none select-none',
  ),
  {
    variants: {
      size: {
        xsmall: 'h-16 min-w-20 p-2',
        small: 'h-20 min-w-20 p-4',
        medium: 'h-24 min-w-24 p-6',
      },
    },
  },
);
