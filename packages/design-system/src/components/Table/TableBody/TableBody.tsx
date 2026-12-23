import { type FC, useLayoutEffect } from 'react';

import { useTestId } from '../../../utils/testId';
import { TABLE_PREPEND_SKELETON_ROWS } from '../lib';
import { TBody } from '../primitives';
import { useTableContext } from '../TableContext';
import { TableLoadingState } from '../TableLoadingState';
import { TableRow } from '../TableRow';
import { TableBodyRowDndContext } from './TableBodyRowDndContext';
import { TableBodyVirtualizedContainer } from './TableBodyVirtualizedContainer';
import { TableBodyVirtualizedWindow } from './TableBodyVirtualizedWindow';
import { TableFillerRow } from './TableFillerRow';

export const TableBody: FC = () => {
  const { table, isLoading, isLoadingPrevious, virtualized, tbodyRef, virtualizerRef } =
    useTableContext();
  const testId = useTestId('body');
  const rows = table.getRowModel().rows;
  const hasData = rows.length > 0;

  // Non-virtualized render path (also: empty-data fallback for virtualized
  // tables) — clear the virtualizer handle so `scrollToRow` falls back to
  // DOM lookup via `data-row-id`.

  useLayoutEffect(() => {
    if (!virtualized || !hasData) virtualizerRef.current = null;
  }, [virtualized, hasData, virtualizerRef]);

  if (virtualized && hasData) {
    if (virtualized === 'window') {
      return <TableBodyVirtualizedWindow />;
    }

    return <TableBodyVirtualizedContainer />;
  }

  return (
    <TableBodyRowDndContext>
      <TBody ref={tbodyRef} data-testid={testId}>
        {isLoadingPrevious && (
          <TableLoadingState position='start' count={TABLE_PREPEND_SKELETON_ROWS} />
        )}
        {rows.map(row => (
          <TableRow key={row.id} row={row} />
        ))}
        {isLoading && <TableLoadingState />}
        {virtualized !== 'window' && <TableFillerRow />}
      </TBody>
    </TableBodyRowDndContext>
  );
};

TableBody.displayName = 'TableBody';
