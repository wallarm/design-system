import type { FC, ReactNode } from 'react';

import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { useDateRangeContext } from './DateRangeContext';

const dateRangeGroupVariants = cva(
  cn(
    'group/temporal relative flex h-full flex-1 items-center gap-4',
    'transition-opacity focus-within:outline-none',
    'data-disabled:cursor-not-allowed data-disabled:opacity-50',
  ),
);

interface DateRangeGroupProps {
  children: ReactNode;
}

export const DateRangeGroup: FC<DateRangeGroupProps> = ({ children }) => {
  const { groupProps, finalRef, disabled, error } = useDateRangeContext();

  return (
    <div
      {...groupProps}
      ref={finalRef}
      data-slot='date-range-group'
      className={cn(dateRangeGroupVariants())}
      data-disabled={disabled || undefined}
      aria-disabled={disabled || undefined}
      aria-invalid={error || undefined}
    >
      {children}
    </div>
  );
};
