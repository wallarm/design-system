import type { FC, HTMLAttributes, Ref } from 'react';

import { paginationEllipsisVariants } from '../../../components/Pagination/classes';
import { usePaginationSizeContext } from '../../../components/Pagination/PaginationContext';
import { Ellipsis } from '../../../icons';
import { cn } from '../../../utils/cn';
import { parts } from './lib/parts';

export interface PaginationEllipsisProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

/** The `aria-hidden` gap marker. */
export const PaginationEllipsis: FC<PaginationEllipsisProps> = ({ className, ...props }) => {
  const { size } = usePaginationSizeContext();

  return (
    <parts.Ellipsis {...props} className={cn(paginationEllipsisVariants({ size }), className)}>
      <Ellipsis size='md' />
    </parts.Ellipsis>
  );
};

PaginationEllipsis.displayName = 'PaginationEllipsis';
