import { cva } from 'class-variance-authority';
import { cn } from '../../utils/cn';

/**
 * DS `z-50` on the spotlight, the positioner and the content, as the `--layer-index` formula: 50 at
 * the top level, above a lab Drawer or Dialog when opened over one (OB-M11). The content carries it
 * too because a tooltip step's positioner copies the content's z-index (`autoPosition`).
 */
export const TOUR_Z =
  'z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]';

// components/Tour/TourSpotlight.tsx, z as above. `cn` as DS (it merges `outline` away).
export const tourSpotlightVariants = cva(
  cn([
    'border-2 border-border-strong-brand',
    'outline outline-[5px] outline-states-brand-pressed outline-offset-[3px]',
    TOUR_Z,
    'animate-pulse pointer-events-none',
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

// components/Tour/TourPositioner.tsx.
export const tourPositionerVariants = cva('focus-visible:outline-none', {
  variants: {
    type: {
      dialog: `fixed inset-0 ${TOUR_Z} flex items-center justify-center`,
      tooltip: TOUR_Z,
    },
  },
});

// components/Tour/TourContent.tsx.
export const tourContentVariants = cva(
  `relative ${TOUR_Z} flex flex-col overflow-clip focus-visible:outline-none`,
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

// components/Tour/TourBody.tsx.
export const tourBodyVariants = cva('flex flex-col gap-2 py-12 outline-none', {
  variants: {
    type: {
      dialog: 'w-full px-24',
      tooltip: 'pl-16 pr-48',
    },
  },
});

// components/Tour/TourMedia.tsx.
export const tourMediaVariants = cva('w-full overflow-clip', {
  variants: {
    type: {
      dialog: 'shrink-0',
      tooltip: '',
    },
  },
});

// components/Tour/TourFooter.tsx.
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
