import { cva } from 'class-variance-authority';

export const scrollAreaScrollbarVariants = cva(
  'z-30 overflow-hidden rounded-8 bg-transparent transition-opacity duration-fade ease-out',
  {
    variants: {
      orientation: {
        vertical: 'my-auto mr-3 w-4',
        horizontal: 'mx-auto mb-3 h-4',
      },
    },
  },
);

export const scrollAreaScrollbarThumbVariants = cva(
  'bg-badge-slate-dark-alt opacity-0 transition-opacity duration-slow ease-out data-hover:duration-fade',
  {
    variants: {
      orientation: {
        vertical: 'w-4',
        horizontal: 'h-4',
      },
    },
  },
);
