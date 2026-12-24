import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { FIELD_TRANSITION } from '../Input/fieldTransition';

export const inlineEditPreviewVariants = cva(
  // Typography matches Input's `size='small'` (text-sm) so toggling into
  // edit mode causes no visual jump. Vertical padding is per-variant below,
  // since it must match whichever control's own `size='inline-edit'` tier
  // this row toggles into (Input's is py-4/h-28; Textarea's is py-4, no
  // fixed height).
  // px-6 keeps the text readably inset from the extended hover hit target
  // that AttributeValue applies via -ml-7 on this slot (see AttributeValue's
  // InlineEdit hosting seam) — deliberately asymmetric, not a cancel-out pair.
  cn(
    FIELD_TRANSITION,
    'group flex w-full min-w-0 gap-4 rounded-8 border border-transparent px-6 font-sans text-sm text-text-primary',
  ),
  {
    variants: {
      // Multi-line values (Textarea) align the icon to the top, use
      // Textarea's `size='inline-edit'` py-4, and grow with content (lineClamp).
      // Single-line values (Input/NumberInput/Select/Date/Time) center the
      // icon, use Input's `size='inline-edit'` py-4, and fix the row at Input's
      // inline-edit 28px height (border-box: 4px padding + 1px border on each
      // side + the 20px text-sm line-height above = 28px total).
      multiline: {
        true: 'items-start py-4',
        false: 'h-28 items-center py-4',
      },
      activatable: {
        true: '',
        false: '',
      },
      invalid: {
        true: '',
        false: '',
      },
    },
    compoundVariants: [
      // Editable, no error: neutral hover background + primary focus ring.
      {
        activatable: true,
        invalid: false,
        className:
          'cursor-pointer hover:bg-states-primary-hover focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:outline-none active:bg-states-primary-pressed',
      },
      // Editable with an error: hover/focus reveal the destructive text-box border + ring.
      {
        activatable: true,
        invalid: true,
        className:
          'cursor-pointer bg-component-input-bg hover:border-border-strong-danger hover:ring-3 hover:ring-focus-destructive focus-visible:border-border-strong-danger focus-visible:ring-3 focus-visible:ring-focus-destructive focus-visible:outline-none',
      },
    ],
    defaultVariants: {
      multiline: false,
      activatable: false,
      invalid: false,
    },
  },
);
