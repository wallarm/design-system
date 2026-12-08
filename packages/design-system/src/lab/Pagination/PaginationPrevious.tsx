import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';
import { PAGINATION_PREVIOUS_LABEL } from '../../components/Pagination/constants';
import { usePaginationSizeContext } from '../../components/Pagination/PaginationContext';
import { ArrowLeft } from '../../icons';
import { parts } from './internal/parts';
import { StepButton } from './internal/StepButton';

export interface PaginationPreviousProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

/** Steps back a page; natively disabled (the DS's, not the kernel's focusable end) on page 1. The DS `Button` (ghost, neutral). */
export const PaginationPrevious: FC<PaginationPreviousProps> = ({ children, ...props }) => {
  const { size } = usePaginationSizeContext();

  return (
    <parts.Previous asChild>
      <StepButton
        aria-label='previous page'
        {...props}
        variant='ghost'
        color='neutral'
        size={size}
        data-slot='pagination-previous'
      >
        <ArrowLeft />
        {children ?? PAGINATION_PREVIOUS_LABEL}
      </StepButton>
    </parts.Previous>
  );
};

PaginationPrevious.displayName = 'PaginationPrevious';
