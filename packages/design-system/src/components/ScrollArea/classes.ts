import { cva } from 'class-variance-authority';

export const scrollAreaScrollbarVariants = cva(
  'z-30 bg-transparent rounded-8 transition-opacity overflow-hidden',
  {
    variants: {
      orientation: {
        vertical: 'w-4 mr-3 my-auto',
        horizontal: 'h-4 mb-3 mx-auto',
      },
    },
  },
);

export const scrollAreaScrollbarThumbVariants = cva(
  'bg-badge-slate-dark-alt opacity-0 transition-opacity',
  {
    variants: {
      orientation: {
        vertical: 'w-4',
        horizontal: 'h-4',
      },
    },
  },
);
