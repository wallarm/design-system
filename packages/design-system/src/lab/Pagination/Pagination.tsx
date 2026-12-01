import type { ComponentProps, FC, ReactNode, Ref } from 'react';
import type { ChangeDetails, PaginationReason } from '@wallarm-org/behaviors';
import { PaginationRoot } from '@wallarm-org/behaviors/react';
import { paginationVariants } from '../../components/Pagination/classes';
import { PAGINATION_ROOT_LABEL } from '../../components/Pagination/constants';
import { PaginationSizeProvider } from '../../components/Pagination/PaginationContext';
import type {
  PaginationPageChangeDetails as DsPaginationPageChangeDetails,
  PaginationPageSizeChangeDetails as DsPaginationPageSizeChangeDetails,
  PaginationAlign,
  PaginationSize,
} from '../../components/Pagination/types';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';

/** The DS details, plus why the page changed. */
export type PaginationPageChangeDetails = DsPaginationPageChangeDetails & {
  reason: PaginationReason;
};
/** The DS details, plus why the page size changed. */
export type PaginationPageSizeChangeDetails = DsPaginationPageSizeChangeDetails & {
  reason: PaginationReason;
};

export interface PaginationProps
  extends Omit<ComponentProps<'nav'>, 'aria-label' | 'children' | 'className' | 'ref'>,
    TestableProps {
  /** Total number of data items. 0 gives no pages. */
  count?: number;
  /** Controlled current page (1-based). Shown as given, never clamped (Zag). */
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
  onPageChange?: (details: PaginationPageChangeDetails) => void;
  onPageSizeChange?: (details: PaginationPageSizeChangeDetails) => void;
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
  count,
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
  const handlePageChange = (
    page: number,
    { pageSize, reason }: ChangeDetails<PaginationReason> & { pageSize: number },
  ) => onPageChange?.({ page, pageSize, reason });
  const handlePageSizeChange = (pageSize: number, { reason }: ChangeDetails<PaginationReason>) =>
    onPageSizeChange?.({ pageSize, reason });

  return (
    <PaginationSizeProvider size={size}>
      <TestIdProvider value={testId}>
        <PaginationRoot
          {...props}
          total={count}
          siblings={siblingCount}
          boundaries={boundaryCount}
          onPageChange={handlePageChange}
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
