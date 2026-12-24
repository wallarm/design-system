import type { FC, MouseEvent, ReactNode } from 'react';

import type { ListStatus } from '@wallarm-org/behaviors';

import { Button } from '../../components/Button';
import {
  filterCascadeErrorClassNames,
  filterCascadeSkeletonClassNames,
} from '../../components/FilterCascade/classes';
import { Skeleton } from '../../components/Skeleton';
import { useTestId } from '../../utils/testId';

// FilterCascadeLevel's lazy-level rows, shared by the lab Select's levels and pages and by the
// Listbox's and TreeView's pages (step 8 §3).

// FilterCascadeLevel's LevelLoading: three option outlines (Task 1 L2).
const SKELETON_WIDTHS = [64, 48, 56];

interface LevelStatusProps {
  /** `select-level-…` under a level's parent row, `{list}-…` after a list's last row. */
  slot: string;
  'data-testid'?: string;
}

/**
 * @internal FilterCascadeLevel's LevelLoading, without its inner aria-busy: the level group or the
 * list has it (R45).
 */
export const LevelLoading: FC<LevelStatusProps> = ({ slot, 'data-testid': testId }) => (
  <div data-slot={slot} data-testid={testId} className='flex flex-col gap-1'>
    {SKELETON_WIDTHS.map(width => (
      <div key={width} className={filterCascadeSkeletonClassNames}>
        <Skeleton width='16px' height='16px' rounded='full' />
        <Skeleton width={`${width}%`} height='12px' rounded={4} />
      </div>
    ))}
  </div>
);

/** @internal FilterCascadeLevel's error row: `Couldn’t load` and its Retry button (children). */
export const LevelErrorRow: FC<LevelStatusProps & { children: ReactNode }> = ({
  slot,
  children,
  'data-testid': testId,
}) => (
  <div data-slot={slot} data-testid={testId} className={filterCascadeErrorClassNames}>
    Couldn’t load
    {children}
  </div>
);

interface ListStatusRowsProps {
  /** The list's slot prefix: `listbox-loading-more`, `tree-load-error`. */
  list: 'listbox' | 'tree';
  status?: ListStatus;
  /** Retry's click: the list's `onLoadMore`. Without it the error row has no Retry. */
  onRetry?: () => void;
}

/**
 * @internal A paged Listbox's or TreeView's status rows, after its last row: three outlines while a page
 * loads, `Couldn’t load` and Retry when it failed. `{id}--loading-more`, `--load-error`, `--load-more-retry`.
 */
export const ListStatusRows: FC<ListStatusRowsProps> = ({ list, status, onRetry }) => {
  const loadingTestId = useTestId('loading-more');
  const errorTestId = useTestId('load-error');
  const retryTestId = useTestId('load-more-retry');
  // The Retry button unmounts as the page loads again: keep the focus in the list, on its tab stop.
  const handleRetry = (event: MouseEvent<HTMLButtonElement>) => {
    onRetry?.();
    event.currentTarget
      .closest('[role=listbox],[role=tree]')
      ?.querySelector<HTMLElement>('[tabindex="0"]')
      ?.focus({ preventScroll: true });
  };
  if (status === 'loading') {
    return <LevelLoading slot={`${list}-loading-more`} data-testid={loadingTestId} />;
  }
  if (status !== 'error') return null;
  return (
    <LevelErrorRow slot={`${list}-load-error`} data-testid={errorTestId}>
      {onRetry && (
        <Button
          type='button'
          variant='ghost'
          color='neutral'
          size='small'
          data-testid={retryTestId}
          onClick={handleRetry}
        >
          Retry
        </Button>
      )}
    </LevelErrorRow>
  );
};

ListStatusRows.displayName = 'ListStatusRows';
