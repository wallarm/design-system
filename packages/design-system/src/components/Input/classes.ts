import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { FIELD_TRANSITION } from './fieldTransition';

export const inputVariants = cva(
  cn(
    FIELD_TRANSITION,
    'flex w-full rounded-8 border bg-component-input-bg px-12',
    'font-sans text-sm text-text-primary placeholder:text-text-secondary',
    // `line-height` isn't reliably inherited onto `::placeholder` across
    // browsers (Chrome resolves it to the UA-default `normal`, not the
    // element's own text-sm/20px) — reapply `text-sm` (font-size + line-
    // height together) scoped to the placeholder so it centers identically
    // to real typed text instead of sitting a couple pixels lower.
    'placeholder:text-sm',
    'shadow-xs',
    'focus-visible:ring-3 focus-visible:outline-none',

    'disabled:aria-disabled:cursor-not-allowed disabled:aria-disabled:opacity-50',
  ),
  {
    variants: {
      error: {
        true: cn(
          'border-border-strong-danger',

          'hover:not-disabled:border-border-strong-danger',
          'hover:not-disabled:outline-none',
          'hover:not-disabled:ring-3',
          'hover:not-disabled:ring-focus-destructive-hover',

          'focus-visible:ring-focus-destructive',
        ),
        false: cn(
          'border-border-primary',

          'hover:not-disabled:border-component-border-input-hover',

          'focus-visible:not-disabled:border-border-strong-primary',
          'focus-visible:ring-focus-primary',
        ),
      },
      // 24/28/32/36px scale, matching InputGroup/Textarea/DateInput/TimeInput.
      // Vertical padding is (height - 20) / 2 so the text-sm/20px-line-height
      // value stays vertically centered at every size.
      size: {
        default: 'h-36 py-8',
        medium: 'h-32 py-6',
        small: 'h-24 py-2',
        'inline-edit': 'h-28 py-4',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);
