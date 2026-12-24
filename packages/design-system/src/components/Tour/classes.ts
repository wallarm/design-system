import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

export const tourSpotlightVariants = cva(
  cn([
    'border-2 border-border-strong-brand',
    'outline-[5px] outline-offset-[3px] outline-states-brand-pressed',
    'pointer-events-none z-50 animate-pulse motion-reduce:animate-none',
    // Zag suppresses same-target positioning updates, but clears its inline
    // duration when changing targets so this transition can run.
    'transition-[top,left,width,height] duration-indicator ease-panel motion-reduce:transition-none',
  ]),
  {
    variants: {
      shape: {
        rect: 'rounded-md',
        circle: 'rounded-full!',
      },
    },
  },
);

// zag gives the tooltip-step positioner `isolation: isolate` but no z-index, so it is a
// z-auto stacking context that traps TourContent's z-50 under the z-40 backdrop.
export const tourPositionerVariants = cva('focus-visible:outline-none', {
  variants: {
    type: {
      dialog: 'fixed inset-0 z-50 flex items-center justify-center',
      tooltip: 'z-50',
    },
  },
});

export const tourContentVariants = cva(
  'relative z-50 flex flex-col overflow-clip focus-visible:outline-none',
  {
    variants: {
      type: {
        dialog: [
          'origin-center motion-dialog',
          'w-[400px]',
          'items-center',
          'bg-bg-surface-2 text-text-primary',
          'rounded-12 border border-border-primary-light shadow-xl',
        ],
        tooltip: [
          'origin-(--transform-origin) motion-popup',
          'max-w-[400px] min-w-[256px]',
          'items-start',
          'bg-component-tooltip-bg text-text-primary-alt',
          'rounded-16 shadow-md',
        ],
      },
    },
  },
);

export const tourBodyVariants = cva('flex flex-col gap-2 py-12 outline-none', {
  variants: {
    type: {
      dialog: 'w-full px-24',
      tooltip: 'pr-48 pl-16',
    },
  },
});

export const tourMediaVariants = cva('w-full overflow-clip', {
  variants: {
    type: {
      dialog: 'shrink-0',
      tooltip: '',
    },
  },
});

export const tourFooterVariants = cva('flex items-center', {
  variants: {
    type: {
      dialog: 'w-full px-24 py-16',
      tooltip: 'w-full px-16 pb-16',
    },
    alignment: {
      between: 'justify-between',
      end: 'justify-end',
    },
  },
});

export const tourProgressVariants = cva('font-sans text-sm leading-sm font-normal tabular-nums', {
  variants: {
    type: {
      dialog: 'text-text-secondary',
      tooltip: 'text-text-secondary-alt',
    },
  },
});
