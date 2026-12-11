import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn';

export const tagVariants = cva(
  cn(
    'inline-flex items-center',
    'rounded-8 border border-border-primary overlay',
    // `overlay` clips its children; an agent's glyph is lifted onto the text line and must not be cropped
    'has-[[data-slot=agent-glyph]]:overflow-visible',
    'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary',
    'transition-colors cursor-pointer',

    // TagClose
    '[&_[data-slot=tag-close]]:cursor-pointer',
  ),
  {
    variants: {
      disabled: {
        true: 'opacity-50 cursor-not-allowed pointer-events-none',
        false:
          'hover:overlay-states-primary-hover active:overlay-states-primary-pressed focus-visible:overlay-states-primary-hover',
      },
    },
  },
);
