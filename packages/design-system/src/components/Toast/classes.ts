import { cva } from 'class-variance-authority';

export const toastVariants = cva(
  'group relative flex min-w-[256px] max-w-[560px] items-start gap-12 rounded-16 bg-component-toast-bg text-text-primary-alt p-12 pl-16 shadow-lg transition-all',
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
