import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

export const skeletonVariants = cva(
  cn('overflow-hidden', 'shimmer-block forced-colors:outline forced-colors:-outline-offset-1'),
  {
    variants: {
      transparent: {
        true: '',
        false: 'bg-bg-surface-1',
      },
      rounded: {
        none: 'rounded-none',
        full: 'rounded-full',
        2: 'rounded-2',
        4: 'rounded-4',
        6: 'rounded-6',
        8: 'rounded-8',
        10: 'rounded-10',
        12: 'rounded-12',
        16: 'rounded-16',
        24: 'rounded-24',
        32: 'rounded-32',
      },
      withDimensions: {
        true: 'h-(--skeleton-height) w-(--skeleton-width)',
      },
      withChildren: {
        true: 'pointer-events-none text-transparent select-none *:invisible',
      },
    },
    defaultVariants: {
      transparent: true,
    },
  },
);
