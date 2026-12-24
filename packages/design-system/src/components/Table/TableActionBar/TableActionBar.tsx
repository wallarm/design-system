import { Children, type FC, isValidElement, type ReactNode } from 'react';

import { Popover as ArkUiPopover } from '@ark-ui/react/popover';

import { Portal as ArkUiPortal } from '../../../lib/portal/Portal';
import { useTestId } from '../../../utils/testId';
import { ActionBarActions } from '../../ActionBar';
import { ActionBarAnnouncer } from '../../ActionBar/ActionBarAnnouncer';
import { ActionBarSurface } from '../../ActionBar/ActionBarSurface';
import { useTableValue } from '../lib';
import { useTableContext } from '../TableContext';
import { TableActionBarSelection } from './TableActionBarSelection';

export interface TableActionBarProps {
  /**
   * Action controls rendered on the right (consumer-owned `<Button>`s, etc.).
   * A single direct `<TableActionBarSelection>` child is recognized and used to
   * override the default selection summary on the left; everything else is
   * treated as an action control.
   */
  children?: ReactNode;
}

export const TableActionBar: FC<TableActionBarProps> = ({ children }) => {
  const testId = useTestId('action-bar');

  const { table } = useTableContext();
  const count = Object.keys(table.state.rowSelection).length;
  const allSelected = useTableValue(() => table.getIsAllRowsSelected());
  // Pull an optional consumer-supplied selection override out of the children;
  // the remaining nodes are action controls.
  const items = Children.toArray(children);
  const selectionOverride = items.find(
    child => isValidElement(child) && child.type === TableActionBarSelection,
  );
  const actions = items.filter(child => child !== selectionOverride);

  return (
    <ArkUiPortal>
      <ActionBarAnnouncer count={count} open={count > 0} />
      <ArkUiPopover.Positioner>
        <ArkUiPopover.Content asChild>
          <ActionBarSurface
            count={count}
            open={count > 0}
            onClear={() => table.resetRowSelection()}
            onSelectAll={() => table.toggleAllRowsSelected(true)}
            allSelected={allSelected}
            data-testid={testId}
            className='z-50 gap-40'
          >
            {selectionOverride ?? <TableActionBarSelection />}
            <ActionBarActions>{actions}</ActionBarActions>
          </ActionBarSurface>
        </ArkUiPopover.Content>
      </ArkUiPopover.Positioner>
    </ArkUiPortal>
  );
};

TableActionBar.displayName = 'TableActionBar';
