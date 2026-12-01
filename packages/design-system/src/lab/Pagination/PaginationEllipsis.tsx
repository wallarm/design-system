import type { FC, HTMLAttributes, Ref } from 'react';
import { PaginationEllipsis as PaginationEllipsisPart } from '@wallarm-org/behaviors/react';
import { paginationEllipsisVariants } from '../../components/Pagination/classes';
import { usePaginationSizeContext } from '../../components/Pagination/PaginationContext';
import { Ellipsis } from '../../icons';
import { cn } from '../../utils/cn';

export interface PaginationEllipsisProps extends HTMLAttributes<HTMLDivElement> {
  /** Index of this ellipsis within the pages array (the DS's; kept for the swap, not rendered). */
  index: number;
  ref?: Ref<HTMLDivElement>;
}

/** The `aria-hidden` gap marker. */
export const PaginationEllipsis: FC<PaginationEllipsisProps> = ({
  index: _index,
  className,
  ...props
}) => {
  const { size } = usePaginationSizeContext();

  return (
    <PaginationEllipsisPart
      {...props}
      className={cn(paginationEllipsisVariants({ size }), className)}
    >
      <Ellipsis size='md' />
    </PaginationEllipsisPart>
  );
};

PaginationEllipsis.displayName = 'PaginationEllipsis';
