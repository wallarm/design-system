import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

export const fieldVariants = cva(
  'group/field flex w-full min-w-0 gap-4 data-[invalid=true]:text-text-danger',
  {
    variants: {
      orientation: {
        vertical: ['flex-col [&>*]:w-full [&>.sr-only]:w-auto'],
        horizontal: [
          'flex-row items-center',
          '[&>[data-slot=field-label]]:flex-auto',
          'has-[>[data-slot=field-content]]:items-start has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
        ],
        responsive: [
          'flex-col @md/field-group:flex-row @md/field-group:items-center [&>*]:w-full @md/field-group:[&>*]:w-auto [&>.sr-only]:w-auto',
          '@md/field-group:[&>[data-slot=field-label]]:flex-auto',
          '@md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
        ],
      },
    },
    defaultVariants: {
      orientation: 'vertical',
    },
  },
);

export const fieldLabelClassNames = cn(
  'group/field-label flex w-fit gap-4 text-sm leading-snug font-medium text-text-primary transition-opacity group-data-[disabled=true]/field:opacity-50',
  'has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:rounded-8 has-[>[data-slot=field]]:border [&>[data-slot=field]]:p-4',
);

export const fieldDescriptionClassNames = cn(
  'text-sm leading-normal font-normal text-text-secondary group-has-[[data-orientation=horizontal]]/field:text-balance',
  'last:mt-0 nth-last-2:-mt-1 [[data-variant=legend]+&]:mb-16',
);

export const fieldErrorClassNames = cn('flex gap-4 text-text-danger');

export const fieldLegendClassNames = cn(
  'font-medium text-text-primary',
  'data-[variant=legend]:text-lg',
  'data-[variant=label]:text-sm',
  '[&+[data-slot=field-group]]:mt-16',
);

/** Merged after `linkVariants({ type, weight: 'medium', size: 'sm' })`. */
export const fieldActionClassNames =
  'ml-auto hover:decoration-transparent active:decoration-transparent';
