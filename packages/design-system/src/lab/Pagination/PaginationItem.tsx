import type { ButtonHTMLAttributes, FC, Ref } from 'react';
import { PaginationItem as PaginationItemPart } from '@wallarm-org/behaviors/react';
import { paginationItemVariants } from '../../components/Pagination/classes';
import { usePaginationSizeContext } from '../../components/Pagination/PaginationContext';
import { cn } from '../../utils/cn';

export interface PaginationItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 1-based page number. */
  value: number;
  ref?: Ref<HTMLButtonElement>;
}

/** A page button: `aria-current="page"` and `data-selected` on the current page. */
export const PaginationItem: FC<PaginationItemProps> = ({ className, ...props }) => {
  const { size } = usePaginationSizeContext();

  return (
    <PaginationItemPart {...props} className={cn(paginationItemVariants({ size }), className)} />
  );
};

PaginationItem.displayName = 'PaginationItem';
