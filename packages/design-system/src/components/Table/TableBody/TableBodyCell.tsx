import type { useSortable } from '@dnd-kit/sortable';
import { type Cell, flexRender, type RowData } from '@tanstack/react-table';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../Tooltip';
import { DROP_INDICATOR_BASE } from '../classes';
import { useMasterCell } from '../hooks';
import {
  ConsumerRender,
  type DSTableFeatures,
  getAlignClass,
  getExpandBorderClass,
  TABLE_EXPAND_COLUMN_ID,
  useColumnDndStyle,
  useColumnPinning,
  useTableValue,
  withTableState,
} from '../lib';
import { Td } from '../primitives';
import { useTableContext } from '../TableContext';
import { TableMasterCellActions } from '../TableMasterCellActions';

interface TableBodyCellProps<T extends RowData> {
  cell: Cell<DSTableFeatures, T, unknown>;
  colSpan?: number;
  className?: string;
  disablePinnedShadow?: boolean;
  /** Cell belongs to the table's last row — drop the bottom border, the frame draws it */
  lastRow?: boolean;
  dragListeners?: ReturnType<typeof useSortable>['listeners'];
  dragAttributes?: ReturnType<typeof useSortable>['attributes'];
  /** Orange line indicator for row drag-and-drop placement */
  dropIndicator?: 'above' | 'below';
  /** Keep the cell (column alignment, borders) but render no content */
  empty?: boolean;
}

export const TableBodyCell = <T extends RowData>({
  cell,
  colSpan,
  className,
  disablePinnedShadow,
  lastRow,
  dragListeners,
  dragAttributes,
  dropIndicator,
  empty,
}: TableBodyCellProps<T>) => {
  const { table, masterColumnId } = useTableContext<T>();
  const testId = useTestId('body-cell');
  const column = cell.column;
  const meta = column.columnDef.meta;
  const isExpandColumn = column.id === TABLE_EXPAND_COLUMN_ID;
  const isRowExpanded = useTableValue(() => cell.row.getIsExpanded());
  const isExpandedToggle = isExpandColumn && (isRowExpanded || cell.row.depth > 0);
  const size = useTableValue(() => column.getSize());

  const dndStyle = useColumnDndStyle(column.id);
  const { isPinned, pinningStyles, lastPinnedLeft: lastLeft } = useColumnPinning(column);
  const { isMasterTrigger, handleClick, tooltipText } = useMasterCell<T>(column.id, cell.row.id);

  const isCut = column.id === masterColumnId || meta?.resizeType === 'cut';
  // Consumer renderers each get an element of their own (flexRender makes a
  // function `cell` the element type), so their hooks and context reads live in
  // their own fiber. The element is recreated on every table state change, so
  // getters the renderer reads (`row.getIsSelected()`, ...) stay fresh.
  const content = withTableState(table.state, () =>
    flexRender(cell.column.columnDef.cell, cell.getContext()),
  );
  const renderMenuAction = meta?.renderMenuAction;
  const hasActions = !!renderMenuAction;
  const menuAction =
    isCut && renderMenuAction ? (
      <ConsumerRender render={renderMenuAction} arg={cell.row} rev={table.state} />
    ) : undefined;

  const renderContent = () => {
    const wrappedContent = tooltipText ? (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className='min-w-0 [&>*]:block [&>*]:truncate'>{content}</span>
        </TooltipTrigger>
        <TooltipContent>{tooltipText}</TooltipContent>
      </Tooltip>
    ) : (
      <span className='min-w-0 [&>*]:block [&>*]:truncate'>{content}</span>
    );

    if (isCut && hasActions) {
      return (
        <div className='flex items-center justify-between gap-2'>
          {/* Same as a master cell without actions: forcing `block` on rich content breaks it (Avatar is inline-grid). */}
          <div className='min-w-0 overflow-x-clip'>{tooltipText ? wrappedContent : content}</div>
          <TableMasterCellActions>{menuAction}</TableMasterCellActions>
        </div>
      );
    }

    if (isCut) {
      return (
        // Clip the width only: an agent glyph's optical lift rises above the line (Radar's dish) into the cell padding.
        <div className='overflow-x-clip' style={{ minWidth: column.columnDef.size }}>
          {tooltipText ? wrappedContent : content}
        </div>
      );
    }

    return tooltipText ? wrappedContent : content;
  };

  return (
    <Td
      data-testid={testId}
      className={cn(
        dndStyle.className,
        getAlignClass(meta),
        getExpandBorderClass(isExpandColumn, cell.row.depth, lastRow),
        isCut && 'pr-0',
        (isMasterTrigger || tooltipText) && 'cursor-pointer',
        dragListeners && 'cursor-grab active:cursor-grabbing',
        dropIndicator && DROP_INDICATOR_BASE,
        dropIndicator === 'above' && 'after:top-0',
        dropIndicator === 'below' && 'after:-bottom-px',
        meta?.cellClassName,
        className,
      )}
      pinned={isPinned === 'start'}
      lastPinnedLeft={disablePinnedShadow ? false : lastLeft}
      expanded={isExpandedToggle}
      lastRow={lastRow}
      onClick={isMasterTrigger ? handleClick : undefined}
      style={{
        ...pinningStyles,
        width: size,
        ...dndStyle.style,
        ...(isCut && { overflow: 'hidden' }),
        // Force overflow:visible so the ::after indicator line extends past
        // the padding box into the border zone (overrides both the overlay
        // utility and the isCut overflow:hidden above).
        ...(dropIndicator && { overflow: 'visible' }),
      }}
      colSpan={colSpan}
      {...dragListeners}
      {...dragAttributes}
    >
      {!empty && renderContent()}
    </Td>
  );
};

TableBodyCell.displayName = 'TableBodyCell';
