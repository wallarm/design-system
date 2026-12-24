import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

export const tagVariants = cva(
  cn(
    'inline-flex items-center',
    'overlay rounded-8 border border-border-primary',
    // `overlay` clips its children; an agent's glyph is lifted onto the text line and must not be cropped
    'has-[[data-slot=agent-glyph]]:overflow-visible',
    'focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:outline-none',
    'cursor-pointer transition-[color,background-color,border-color,box-shadow,opacity]',

    // TagClose
    '[&_[data-slot=tag-close]]:cursor-pointer',
  ),
  {
    variants: {
      disabled: {
        true: 'pointer-events-none cursor-not-allowed opacity-50',
        false:
          'hover:overlay-states-primary-hover focus-visible:overlay-states-primary-hover active:overlay-states-primary-pressed',
      },
    },
  },
);
