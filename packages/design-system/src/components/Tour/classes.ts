import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn';

export const tourSpotlightVariants = cva(
  cn([
    'border-2 border-border-strong-brand',
    'outline outline-[5px] outline-states-brand-pressed outline-offset-[3px]',
    'z-50 animate-pulse pointer-events-none',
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
          'w-[400px]',
          'items-center',
          'bg-bg-surface-2 text-text-primary',
          'border border-border-primary-light rounded-12 shadow-xl',
        ],
        tooltip: [
          'min-w-[256px] max-w-[400px]',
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
      tooltip: 'pl-16 pr-48',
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

export const tourProgressVariants = cva('font-sans font-regular text-sm leading-sm', {
  variants: {
    type: {
      dialog: 'text-text-secondary',
      tooltip: 'text-text-secondary-alt',
    },
  },
});
