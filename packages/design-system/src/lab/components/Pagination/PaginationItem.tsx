import type { ButtonHTMLAttributes, FC, Ref } from 'react';

import { usePaginationState } from '@wallarm-org/behaviors/react';

import { paginationItemVariants } from '../../../components/Pagination/classes';
import { usePaginationSizeContext } from '../../../components/Pagination/PaginationContext';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { parts } from './lib/parts';

export interface PaginationItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 1-based page number. */
  value: number;
  ref?: Ref<HTMLButtonElement>;
}

/** A page button: `aria-current="page"` and `data-selected` on the current page. */
export const PaginationItem: FC<PaginationItemProps> = ({
  value,
  className,
  'aria-label': ariaLabel,
  'data-testid': testIdProp,
  ...props
}: PaginationItemProps & { 'data-testid'?: string }) => {
  const { size } = usePaginationSizeContext();
  const testId = useTestId('item', testIdProp);
  const current = usePaginationState((_state, api) => api.getPage() === value);
  const last = usePaginationState(
    (_state, api) => api.getPageCount() > 1 && api.getPageCount() === value,
  );

  return (
    <parts.Link
      {...props}
      page={value}
      // The DS (Zag) names and marks: "page N", "last page, page N", `data-selected`.
      aria-label={ariaLabel ?? (last ? `last page, page ${value}` : `page ${value}`)}
      data-selected={current ? '' : undefined}
      data-testid={testId}
      className={cn(paginationItemVariants({ size }), className)}
    />
  );
};

PaginationItem.displayName = 'PaginationItem';
