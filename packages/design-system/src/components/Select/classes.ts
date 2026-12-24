import { cva } from 'class-variance-authority';

import { FIELD_TRANSITION } from '../Input/fieldTransition';
import type { TagProps } from '../Tag';

export const selectFooterVariants = cva('shrink-0 border-t', {
  variants: {
    variant: {
      /** Free-form footer: padded row on the outline-button surface. */
      default: 'border-border-primary bg-component-outline-button-bg px-16 py-8',
      /**
       * Menu actions row (Figma select-menu footer): the divider bleeds to the menu border, the
       * row keeps the menu's 8px inset and right-aligns its buttons.
       */
      actions: 'flex items-center justify-end gap-8 border-border-primary-light p-8',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

/** The field-shaped trigger (`SelectInput`); shared with the lab Select. */
export const selectInputVariants = cva(
  [
    FIELD_TRANSITION,
    // Layout & container
    'flex w-fit items-center gap-4 rounded-8 border bg-component-input-bg pr-12 shadow-xs',

    // Typography
    'font-sans text-sm text-text-primary placeholder:text-text-secondary',

    // Focus styles for the root element
    'focus-visible:ring-3 focus-visible:outline-none',

    // Disabled state — visuals
    'data-disabled:cursor-not-allowed',
    'data-disabled:opacity-50',

    // Disabled state — block all pointer interactions for children
    'data-disabled:[&_*]:pointer-events-none',

    // Disabled state — suppress any visible focus styles on children
    // (Note: CSS cannot fully prevent focus via keyboard, this is visual only)
    'data-disabled:[&_*]:focus:outline-none',
    'data-disabled:[&_*]:focus-visible:outline-none',
    'data-disabled:[&_*]:focus-within:outline-none',
    'data-disabled:[&_*]:ring-0',

    // Default border + hover border (hover applies only when NOT disabled)
    'border-border-primary not-focus-visible:hover:[&:not([data-disabled])]:border-component-border-input-hover',

    // Focus ring (applies only when NOT disabled)
    'focus-visible:[&:not([data-disabled]):not([data-invalid])]:ring-focus-primary',
    'focus-visible:[&:not([data-disabled]):not([data-invalid])]:border-border-strong-primary',

    // Opened state - base
    '[&[data-state=open]:not([data-disabled])]:ring-3',

    // Opened state - active
    '[&[data-state=open]:not([data-disabled])]:ring-focus-primary',
    '[&[data-state=open]:not([data-disabled])]:border-border-strong-primary',

    // Opened state - invalid
    '[&[data-state=open][data-invalid]:not([data-disabled])]:ring-focus-destructive',
    '[&[data-state=open][data-invalid]:not([data-disabled])]:border-border-strong-danger',

    // Invalid state — base border
    'data-invalid:border-border-strong-danger',

    // Invalid state + hover (hover applies only when NOT disabled)
    'data-invalid:hover:[&:not([data-disabled])]:border-border-strong-danger',
    'data-invalid:hover:[&:not([data-disabled])]:ring-3',
    'data-invalid:hover:[&:not([data-disabled])]:ring-focus-destructive-hover',

    // Invalid state + focus
    'data-invalid:focus-within:ring-focus-destructive',
  ],
  {
    variants: {
      multiple: {
        true: 'text-text-secondary',
        false: 'pl-12',
      },
      empty: {
        true: 'text-text-secondary',
      },
      // 24/28/32/36px scale, matching Input/InputGroup/Textarea/DateInput/TimeInput.
      size: {
        default: 'h-36',
        medium: 'h-32',
        small: 'h-24',
        'inline-edit': 'h-28',
      },
    },
    compoundVariants: [
      {
        multiple: true,
        empty: true,
        className: 'pl-12',
      },
    ],
    defaultVariants: {
      size: 'default',
    },
  },
);

// Tag's own scale (small=16px/medium=20px/large=24px) is unrelated to
// Select's (small=24px/medium=32px/default=36px/inline-edit=28px) — at
// Select's `small` (24px container), a `large` (24px) tag leaves no margin,
// so it steps down to `medium` (20px). Select's `medium`/`default`
// containers (32px/36px) already fit a `large` tag with margin to spare, so
// those stay unchanged. `inline-edit` (28px) has 4px of margin budget for a
// 24px tag, so it also stays at `large`.
export const TAG_SIZE_BY_SELECT_SIZE: Record<
  'small' | 'medium' | 'default' | 'inline-edit',
  TagProps['size']
> = {
  small: 'medium',
  medium: 'large',
  default: 'large',
  'inline-edit': 'large',
};
