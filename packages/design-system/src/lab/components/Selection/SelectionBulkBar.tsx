import { Children, type FC, isValidElement, type ReactElement, type ReactNode } from 'react';

import { Portal } from '@wallarm-org/behaviors/react';

import {
  BulkBarSummary,
  BulkBarSummaryClear,
  BulkBarSummaryCount,
  BulkBarSummarySelectAll,
  BulkBarSummarySeparator,
} from '../../../components/BulkBar';
import type {
  SelectionBulkBarPlacement,
  SelectionBulkBarProps,
} from '../../../components/Selection';
import { selectionBulkBarVariants } from '../../../components/Selection/classes';
import { useSelectionContext } from '../../../components/Selection/useSelectionContext';
import { HStack } from '../../../components/Stack';
import { useTestId } from '../../../utils/testId';
import { usePresence } from '../../lib/presence';

export type { SelectionBulkBarPlacement, SelectionBulkBarProps };

const partition = (children: ReactNode) => {
  let summary: ReactElement | undefined;
  const actions: ReactNode[] = [];
  for (const child of Children.toArray(children)) {
    if (isValidElement(child) && child.type === BulkBarSummary && !summary) summary = child;
    else actions.push(child);
  }
  return { summary, actions };
};

const DefaultSummary: FC = () => {
  const { selectedIds, isAllSelected, selectAll, clear } = useSelectionContext();
  return (
    <BulkBarSummary>
      <BulkBarSummaryCount count={selectedIds.size} />
      <HStack gap={6}>
        <BulkBarSummarySelectAll onClick={selectAll} disabled={isAllSelected} />
        <BulkBarSummarySeparator />
        <BulkBarSummaryClear onClick={clear} />
      </HStack>
    </BulkBarSummary>
  );
};

/**
 * DS `SelectionBulkBar`: shown while something is selected, entering and leaving through the lab
 * presence (`data-state`, the exit animation awaited by `whenExitEnds`) instead of Ark's, and
 * portalled by the behaviors `Portal` when floating. Still `role="toolbar"` without the toolbar's
 * arrow keys, as in DS: every action keeps its Tab stop.
 */
export const SelectionBulkBar: FC<SelectionBulkBarProps> = ({
  'aria-label': ariaLabel = 'Bulk actions',
  'data-testid': testIdProp,
  placement = 'floating',
  children,
}) => {
  const { selectedIds } = useSelectionContext();
  const testId = useTestId('bulk-bar', testIdProp);
  const presence = usePresence(selectedIds.size > 0);
  const { summary, actions } = partition(children);
  const attach = (el: HTMLDivElement | null) => presence.attach(el);

  if (!presence.mounted) return null;
  const bar = (
    <div
      ref={attach}
      role='toolbar'
      aria-label={ariaLabel}
      data-slot='selection-bulk-bar'
      data-testid={testId}
      data-state={presence.state}
      className={selectionBulkBarVariants({ placement })}
    >
      {summary ?? <DefaultSummary />}
      <HStack gap={8} align='center'>
        {actions}
      </HStack>
    </div>
  );
  return placement === 'floating' ? <Portal>{bar}</Portal> : bar;
};

SelectionBulkBar.displayName = 'SelectionBulkBar';
