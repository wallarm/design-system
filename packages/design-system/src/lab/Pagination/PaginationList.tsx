import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';
import { PaginationList as PaginationListPart } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import type { PaginationPage } from './Pagination';
import { PaginationEllipsis } from './PaginationEllipsis';
import { PaginationItem } from './PaginationItem';

export interface PaginationListProps extends Omit<HTMLAttributes<HTMLUListElement>, 'children'> {
  className?: string;
  /** Optional override for rendering each page entry. */
  children?: (page: PaginationPage, index: number) => ReactNode;
  ref?: Ref<HTMLUListElement>;
}

/** The `ul` of the shown range: one plain `li` per page or gap. */
export const PaginationList: FC<PaginationListProps> = ({ className, children, ref, ...props }) => {
  const renderEntry = (page: PaginationPage, index: number) => (
    <li key={page.type === 'page' ? `page-${page.value}` : `ellipsis-${index}`}>
      {children ? (
        children(page, index)
      ) : page.type === 'page' ? (
        <PaginationItem value={page.value}>{page.value}</PaginationItem>
      ) : (
        <PaginationEllipsis />
      )}
    </li>
  );

  return (
    <PaginationListPart {...props} ref={ref} className={cn('flex items-center gap-2', className)}>
      {renderEntry}
    </PaginationListPart>
  );
};

PaginationList.displayName = 'PaginationList';
