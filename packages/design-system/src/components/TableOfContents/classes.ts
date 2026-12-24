import { cva } from 'class-variance-authority';

/** Row link — NavPanel row states (focus-visible gets the hover fill), plus the ToC rail indent and a focus ring over the fill. */
export const tableOfContentsItemVariants = cva(
  'overlay flex min-h-32 w-full cursor-pointer items-start gap-8 rounded-10 py-6 pr-8 text-sm text-text-secondary transition-colors outline-none hover:overlay-states-primary-hover hover:text-text-primary focus-visible:overlay-states-primary-hover focus-visible:text-text-primary focus-visible:ring-3 focus-visible:ring-focus-primary active:overlay-states-primary-pressed active:text-text-primary',
  {
    variants: {
      level: {
        1: 'pl-32',
        2: 'pl-48',
      },
      active: {
        true: 'text-text-primary',
        false: '',
      },
    },
    defaultVariants: { level: 1, active: false },
  },
);

/** Minimized-view dash: a 2px bar, long for level 1, short for level 2, longest and dark when active. */
export const tableOfContentsDashVariants = cva(
  'relative block h-14 w-full before:absolute before:top-6 before:left-4 before:h-2 before:rounded-2 before:transition-[width,background-color] before:duration-fast before:ease-out motion-reduce:before:transition-colors',
  {
    variants: {
      level: { 1: '', 2: '' },
      active: {
        true: 'before:w-28 before:bg-text-primary',
        false: 'before:bg-border-primary',
      },
    },
    compoundVariants: [
      { active: false, level: 1, class: 'before:w-21' },
      { active: false, level: 2, class: 'before:w-12' },
    ],
    defaultVariants: { level: 1, active: false },
  },
);

/** Opacity-only Presence surface; the closed hold retains outgoing rows through the fade. */
export const tableOfContentsListVariants = cva(
  'motion-popup [--ds-motion-enter:var(--transition-duration-fade)] [--ds-motion-exit:var(--transition-duration-fade-exit)] [--ds-motion-scale:1]',
);

export const tableOfContentsViewVariants = cva('transition-[opacity,visibility] ease-out', {
  variants: {
    visible: {
      true: 'visible opacity-100 duration-fade',
      false: 'invisible opacity-0 duration-fade-exit',
    },
  },
});
