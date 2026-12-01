import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';
import { PaginationPrevious as PaginationPreviousPart } from '@wallarm-org/behaviors/react';
import { Button } from '../../components/Button';
import { PAGINATION_PREVIOUS_LABEL } from '../../components/Pagination/constants';
import { usePaginationSizeContext } from '../../components/Pagination/PaginationContext';
import { ArrowLeft } from '../../icons';

export interface PaginationPreviousProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

/** Steps back a page; natively disabled on page 1. The DS `Button` (ghost, neutral). */
export const PaginationPrevious: FC<PaginationPreviousProps> = ({ children, ...props }) => {
  const { size } = usePaginationSizeContext();

  return (
    <PaginationPreviousPart asChild>
      <Button
        {...props}
        variant='ghost'
        color='neutral'
        size={size}
        data-slot='pagination-previous'
      >
        <ArrowLeft />
        {children ?? PAGINATION_PREVIOUS_LABEL}
      </Button>
    </PaginationPreviousPart>
  );
};

PaginationPrevious.displayName = 'PaginationPrevious';
