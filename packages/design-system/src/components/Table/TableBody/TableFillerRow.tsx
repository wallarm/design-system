import type { FC } from 'react';

import { withTableState } from '../lib';
import { Td, Tr } from '../primitives';
import { useTableContext } from '../TableContext';
import { TableFillerCell } from './TableFillerCell';

/**
 * Last row of the body of every table but a `virtualized='window'` one. The
 * table fills its scroll area (`h-full`), so the column dividers reach its
 * bottom whenever the table has a definite height: a `virtualized='container'`
 * table, or a non-virtualized one the consumer sizes (`h-full`, `flex-1`, a
 * flex item that shrinks). A percentage-height row takes all of the spare
 * height, so the real rows keep their own height instead of the browser
 * stretching them (CORE-2892). With no spare height it is 0px tall.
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
