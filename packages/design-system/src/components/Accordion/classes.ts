import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

export const accordionRootVariants = cva('flex w-full flex-col');

export const accordionItemVariants = cva('w-full', {
  variants: {
    variant: {
      primary: 'flex flex-col',
      secondary: 'flex flex-col',
      section: cn(
        'grid grid-cols-[minmax(0,1fr)_auto] items-center',
        'border-b-1 border-border-primary last:border-b-0',
        'py-8 pr-8 pl-16',
      ),
    },
  },
  defaultVariants: { variant: 'primary' },
});

export const accordionTriggerVariants = cva(
  cn(
    'group/accordion-trigger flex w-full min-w-0 cursor-pointer items-center',
    'transition-[background-color,opacity] duration-hover ease-out motion-reduce:transition-none',
    'rounded-12 bg-transparent',
    'hover:bg-states-primary-hover',
    'active:bg-states-primary-pressed',
    'focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:outline-none',
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent',
    'font-sans text-text-primary',
  ),
  {
    variants: {
      variant: {
        primary: 'h-40 gap-4 px-12 text-base font-normal',
        secondary: cn(
          'h-24 gap-4 px-0 text-sm font-medium text-text-secondary',
          'hover:bg-transparent active:bg-transparent',
        ),
        section: cn(
          'col-start-1 row-start-1 justify-between gap-8 px-0 py-0 text-sm font-medium',
          'hover:bg-transparent active:bg-transparent',
        ),
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

export const accordionActionsVariants = cva(
  cn('col-start-2 row-start-1 flex shrink-0 items-center gap-4 pl-8'),
);

export const accordionTriggerTitleVariants = cva('block min-w-0 flex-1 truncate text-left', {
  variants: {
    variant: {
      primary: '',
      secondary: '',
      section: '[&>*]:align-middle [&>*+*]:ms-8',
    },
  },
  defaultVariants: { variant: 'primary' },
});

export const accordionIndicatorVariants = cva(
  cn(
    'inline-flex shrink-0 items-center justify-center',
    'size-24 rounded-8',
    'transition-[rotate] duration-panel ease-panel motion-reduce:transition-none',
  ),
  {
    variants: {
      variant: {
        primary: 'text-text-primary data-[state=open]:rotate-90',
        secondary: 'text-text-secondary data-[state=open]:rotate-90',
        section: 'text-text-primary data-[state=open]:rotate-180',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

export const accordionContentVariants = cva(
  cn(
    'grid grid-rows-[1fr] overflow-hidden data-[state=closed]:grid-rows-[0fr] data-[state=open]:starting:grid-rows-[0fr]',
    'transition-[grid-template-rows] duration-panel ease-panel motion-reduce:transition-none',
    'data-[state=open]:animate-[ds-accordion-down_var(--transition-duration-panel)_var(--ease-panel)]',
    'data-[state=closed]:animate-[ds-accordion-up_var(--transition-duration-panel)_var(--ease-panel)]',
    'motion-reduce:data-[state=closed]:animate-none motion-reduce:data-[state=open]:animate-none',
  ),
  {
    variants: {
      variant: {
        primary: '',
        secondary: '',
        section: 'col-span-2 row-start-2',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

export const accordionContentInnerVariants = cva('pt-8');
