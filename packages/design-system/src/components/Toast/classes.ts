import { cva } from 'class-variance-authority';

export const toastVariants = cva(
  'group relative flex max-w-[560px] min-w-[256px] items-start gap-12 rounded-16 bg-component-toast-bg p-12 pl-16 text-text-primary-alt shadow-lg transition-all',
  {
    variants: {
      variant: {
        extended: 'flex-col',
        simple: 'flex-row items-center',
      },
    },
    defaultVariants: {
      variant: 'simple',
    },
  },
);
