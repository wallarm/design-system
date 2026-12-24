import type { ComponentProps, FC, ReactNode, Ref } from 'react';

import type { ChangeDetails, PaginationOptions, PaginationReason } from '@wallarm-org/behaviors';
import { PaginationRoot } from '@wallarm-org/behaviors/react';

import { paginationVariants } from '../../../components/Pagination/classes';
import { PAGINATION_ROOT_LABEL } from '../../../components/Pagination/constants';
import { PaginationSizeProvider } from '../../../components/Pagination/PaginationContext';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';

/**
 * Why the page changed. `page-size-reset`: a page size commit left the page out of range;
 * `first-press` / `last-press`: a composed `PaginationFirst` / `PaginationLast`;
 * `imperative`: an agent's `setPage`.
 */
export type PaginationPageChangeReason = PaginationReason;
/** Why the page size changed: a pick in `PaginationPageSize`, or an agent's `setPageSize` (`imperative`). */
export type PaginationPageSizeChangeReason = 'item-press' | 'imperative';
/** Cancelable (`cancel()` vetoes an uncontrolled change), with the page size in effect. */
export type PaginationPageChangeDetails = ChangeDetails<PaginationPageChangeReason> & {
  pageSize: number;
};
export type PaginationPageSizeChangeDetails = ChangeDetails<PaginationPageSizeChangeReason>;
export type PaginationSize = 'medium' | 'small';
export type PaginationAlign = 'left' | 'center' | 'right';
/** One entry of the shown range: a page, or a gap. */
export type PaginationPage = { type: 'page'; value: number } | { type: 'ellipsis' };

export interface PaginationProps
  extends
    Omit<ComponentProps<'nav'>, 'aria-label' | 'children' | 'className' | 'ref'>,
    TestableProps {
  /** Number of items (not pages); at least one page (O4). @default 1 */
  total?: number;
  /** Controlled current page (1-based). A page past the end reads as the last (O5). */
  page?: number;
  /** Uncontrolled initial page. @default 1 */
  defaultPage?: number;
  /** Controlled items-per-page. */
  pageSize?: number;
  /** Uncontrolled initial items-per-page. @default 10 */
  defaultPageSize?: number;
  /** Pages shown beside the active page. @default 1 */
  siblingCount?: number;
  /** Pages shown at the start/end. @default 1 */
  boundaryCount?: number;
  /** Called before the change, never on mount. */
  onPageChange?: (page: number, details: PaginationPageChangeDetails) => void;
  /** Called before the change, never on mount. */
  onPageSizeChange?: (pageSize: number, details: PaginationPageSizeChangeDetails) => void;
  /** Visual size. @default 'medium' */
  size?: PaginationSize;
  /** Horizontal alignment of the row. @default 'left' */
  align?: PaginationAlign;
  'aria-label'?: string;
  className?: string;
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
}

/** A `nav` of page buttons and Previous/Next steps on the behaviors `pagination` primitive. */
export const Pagination: FC<PaginationProps> = ({
  siblingCount,
  boundaryCount,
  onPageChange,
  onPageSizeChange,
  size = 'medium',
  align = 'left',
  className,
  'data-testid': testId,
  'aria-label': ariaLabel = PAGINATION_ROOT_LABEL,
  ...props
}) => {
  // The kernel objects as they are (a copy would freeze `canceled`). Only a pick or an agent
  // changes the page size.
  const handlePageSizeChange: PaginationOptions['onPageSizeChange'] =
    onPageSizeChange &&
    ((pageSize, details) => {
      if (details.reason === 'item-press' || details.reason === 'imperative') {
        onPageSizeChange(pageSize, details);
      }
    });
  return (
    <PaginationSizeProvider size={size}>
      <TestIdProvider value={testId}>
        <PaginationRoot
          {...props}
          siblings={siblingCount}
          boundaries={boundaryCount}
          onPageChange={onPageChange}
          onPageSizeChange={handlePageSizeChange}
          aria-label={ariaLabel}
          className={cn(paginationVariants({ align }), className)}
          data-testid={testId}
        />
      </TestIdProvider>
    </PaginationSizeProvider>
  );
};

Pagination.displayName = 'Pagination';
