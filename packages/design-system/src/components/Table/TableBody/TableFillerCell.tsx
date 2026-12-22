import type { FC } from 'react';

import type { Column, RowData } from '@tanstack/react-table';

import { type DSTableFeatures, useColumnPinning } from '../lib';
import { Td } from '../primitives';

interface TableFillerCellProps {
  column: Column<DSTableFeatures, RowData, unknown>;
}

/** Empty cell of `TableFillerRow`: carries its column's divider and pinning, nothing else. */
export const TableFillerCell: FC<TableFillerCellProps> = ({ column }) => {
  const { isPinned, pinningStyles, lastPinnedLeft } = useColumnPinning(column);

  return (
    <Td
      pinned={isPinned === 'start'}
      lastPinnedLeft={lastPinnedLeft}
      lastRow
      className='p-0'
      style={pinningStyles}
    />
  );
};

TableFillerCell.displayName = 'TableFillerCell';
