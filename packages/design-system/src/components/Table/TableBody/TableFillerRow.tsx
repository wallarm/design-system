import type { FC } from 'react';
import { withTableState } from '../lib';
import { Td, Tr } from '../primitives';
import { useTableContext } from '../TableContext';
import { TableFillerCell } from './TableFillerCell';

/**
 * Last row of a `virtualized='container'` body. The table fills the container
 * (`h-full`) so the column dividers reach its bottom; a percentage-height row
 * takes all of the spare height, so the real rows keep their own height
 * instead of the browser stretching them (CORE-2892).
 */
export const TableFillerRow: FC = () => {
  const { table, stretch } = useTableContext();

  // Same order as the header and body cells: pinned regions hoisted.
  const columns = withTableState(table.state, () => [
    ...table.getStartVisibleLeafColumns(),
    ...table.getCenterVisibleLeafColumns(),
    ...table.getEndVisibleLeafColumns(),
  ]);

  return (
    <Tr aria-hidden className='h-full'>
      {columns.map(column => (
        <TableFillerCell key={column.id} column={column} />
      ))}
      {!stretch && <Td pinned={false} lastRow className='p-0' />}
    </Tr>
  );
};

TableFillerRow.displayName = 'TableFillerRow';
