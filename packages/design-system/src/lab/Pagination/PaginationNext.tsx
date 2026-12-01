import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';
import { PaginationNext as PaginationNextPart } from '@wallarm-org/behaviors/react';
import { Button } from '../../components/Button';
import { PAGINATION_NEXT_LABEL } from '../../components/Pagination/constants';
import { usePaginationSizeContext } from '../../components/Pagination/PaginationContext';
import { ArrowRight } from '../../icons';

export interface PaginationNextProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

/** Steps forward a page; natively disabled on the last page. The DS `Button` (ghost, neutral). */
export const PaginationNext: FC<PaginationNextProps> = ({ children, ...props }) => {
  const { size } = usePaginationSizeContext();

  return (
    <PaginationNextPart asChild>
      <Button {...props} variant='ghost' color='neutral' size={size} data-slot='pagination-next'>
        {children ?? PAGINATION_NEXT_LABEL}
        <ArrowRight />
      </Button>
    </PaginationNextPart>
  );
};

PaginationNext.displayName = 'PaginationNext';
