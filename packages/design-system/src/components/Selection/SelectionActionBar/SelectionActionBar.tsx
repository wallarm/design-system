import { Children, type FC, isValidElement, type ReactElement, type ReactNode } from 'react';

import { useTestId } from '../../../utils/testId';
import {
  ActionBar,
  ActionBarActions,
  ActionBarSelection,
  type ActionBarProps,
  type ActionBarPlacement,
} from '../../ActionBar';
import { useSelectionContext } from '../useSelectionContext';

const TEST_ID_SLOT = 'action-bar';
const DEFAULT_ARIA_LABEL = 'Bulk actions';

export type SelectionActionBarPlacement = ActionBarPlacement;

export interface SelectionActionBarProps extends Omit<
  ActionBarProps,
  'count' | 'open' | 'onClear' | 'onSelectAll' | 'allSelected'
> {
  /** Override the toolbar accessible name. Defaults to "Bulk actions". */
  'aria-label'?: string;
  'data-testid'?: string;
  /**
   * How the bar is positioned.
   *
   * - `'floating'` (default): portaled to `document.body` and pinned to the
   *   bottom of the viewport with `position: fixed`. Use for page-level
   *   selection lists.
   * - `'absolute'`: rendered in place with `position: absolute`. Anchors to
   *   the nearest positioned ancestor — by default the enclosing `Selection`
   *   root (which is `position: relative`), so the bar pins to the bottom of
   *   the selection area. Use this inside a Drawer or any other bounded
   *   container.
   */
  placement?: SelectionActionBarPlacement;
  children?: ReactNode;
}

interface PartitionedChildren {
  summary: ReactElement | undefined;
  actions: ReactNode[];
}

const partitionChildren = (children: ReactNode): PartitionedChildren => {
  let summary: ReactElement | undefined;
  const actions: ReactNode[] = [];

  for (const child of Children.toArray(children)) {
    if (isValidElement(child) && child.type === ActionBarSelection && !summary) {
      summary = child;
      continue;
    }
    actions.push(child);
  }

  return { summary, actions };
};

export const SelectionActionBar: FC<SelectionActionBarProps> = ({
  'aria-label': ariaLabel = DEFAULT_ARIA_LABEL,
  'data-testid': testIdProp,
  placement = 'floating',
  children,
  ...rest
}) => {
  const { selectedIds, clear, selectAll, isAllSelected } = useSelectionContext();
  const testId = useTestId(TEST_ID_SLOT, testIdProp);

  // Consumer composes a custom <ActionBarSelection> for analytics-tagged links;
  // anything else (action buttons) lives in the right-hand HStack. Without
  // an explicit summary, render the Selection-wired default.
  const { summary, actions } = partitionChildren(children);

  return (
    <ActionBar
      {...rest}
      data-slot='selection-action-bar'
      count={selectedIds.size}
      onClear={clear}
      onSelectAll={selectAll}
      allSelected={isAllSelected}
      placement={placement}
      aria-label={ariaLabel}
      data-testid={testId}
    >
      {summary ?? <ActionBarSelection />}
      <ActionBarActions>{actions}</ActionBarActions>
    </ActionBar>
  );
};

SelectionActionBar.displayName = 'SelectionActionBar';
