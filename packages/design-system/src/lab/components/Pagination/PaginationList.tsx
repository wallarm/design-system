import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { PaginationList as PaginationListPart } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { parts } from './lib/parts';
import type { PaginationPage } from './Pagination';
import { PaginationEllipsis } from './PaginationEllipsis';
import { PaginationItem } from './PaginationItem';

export interface PaginationListProps extends Omit<HTMLAttributes<HTMLUListElement>, 'children'> {
  className?: string;
  /** Optional override for rendering each page entry. */
  children?: (page: PaginationPage, index: number) => ReactNode;
  ref?: Ref<HTMLUListElement>;
}

/**
 * The `ul` of the shown range, one `li` per page or gap: the kernel's `item` part
 * (`data-slot="pagination-list-item"`), so a consumer never writes an `li`.
 */
export const PaginationList: FC<PaginationListProps> = ({ className, children, ref, ...props }) => {
  // Its own suffix: the kernel would name it `--item`, the page button's.
  const itemTestId = useTestId('list-item');
  return (
    <PaginationListPart {...props} ref={ref} className={cn('flex items-center gap-2', className)}>
      {({ items }) =>
        items.map((item, index) => {
          const page: PaginationPage =
            typeof item === 'number' ? { type: 'page', value: item } : { type: 'ellipsis' };
          return (
            <parts.Item key={item} data-testid={itemTestId}>
              {children ? (
                children(page, index)
              ) : typeof item === 'number' ? (
                <PaginationItem value={item}>{item}</PaginationItem>
              ) : (
                <PaginationEllipsis />
              )}
            </parts.Item>
          );
        })
      }
    </PaginationListPart>
  );
};

PaginationList.displayName = 'PaginationList';
