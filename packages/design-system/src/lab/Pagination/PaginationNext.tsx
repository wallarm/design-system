import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';
import { PAGINATION_NEXT_LABEL } from '../../components/Pagination/constants';
import { usePaginationSizeContext } from '../../components/Pagination/PaginationContext';
import { ArrowRight } from '../../icons';
import { parts } from './internal/parts';
import { StepButton } from './internal/StepButton';

export interface PaginationNextProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

/** Steps forward a page; natively disabled (the DS's, not the kernel's focusable end) on the last page. The DS `Button` (ghost, neutral). */
export const PaginationNext: FC<PaginationNextProps> = ({ children, ...props }) => {
  const { size } = usePaginationSizeContext();

  return (
    <parts.Next asChild>
      <StepButton
        aria-label='next page'
        {...props}
        variant='ghost'
        color='neutral'
        size={size}
        data-slot='pagination-next'
      >
        {children ?? PAGINATION_NEXT_LABEL}
        <ArrowRight />
      </StepButton>
    </parts.Next>
  );
};

PaginationNext.displayName = 'PaginationNext';
