// oxlint-disable-next-line no-restricted-imports -- a new row-model array re-creates every row element; memo skips rows whose stable `row` is unchanged (they subscribe via useTableValue)
import { memo, type ReactNode, type Ref, useCallback } from 'react';

import type { Row, RowData } from '@tanstack/react-table';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { DROP_INDICATOR_BASE } from './classes';
import {
  ConsumerRender,
  type DSTableFeatures,
  isGroupRow,
  TABLE_DRAG_HANDLE_COLUMN_ID,
  TABLE_EXPAND_COLUMN_ID,
  TABLE_SELECT_COLUMN_ID,
  useRowDnd,
  useTableValue,
  withTableState,
} from './lib';
import { Td, Tr } from './primitives';
import { TableBodyCell } from './TableBody/TableBodyCell';
import { useRowDndIndicator } from './TableBody/TableBodyRowDndContext';
import { useTableContext } from './TableContext';
import { TableRowExpanded } from './TableRowExpanded';

const SYSTEM_COLUMN_IDS = new Set([
  TABLE_EXPAND_COLUMN_ID,
  TABLE_SELECT_COLUMN_ID,
  TABLE_DRAG_HANDLE_COLUMN_ID,
]);

interface TableFullWidthCellProps {
  colSpan: number;
  lastRow?: boolean;
  dropIndicator?: 'above' | 'below';
  children: ReactNode;
}

/**
 * One cell spanning every data column — the body of a full-width row
 * (`renderFullWidthRow`) or of a full-width group row (`groupRowSpan: 'full'`).
 */
export const TableFullWidthCell = ({
  colSpan,
  lastRow,
  dropIndicator,
  children,
}: TableFullWidthCellProps) => (
  <Td
    pinned={false}
    lastRow={lastRow}
    colSpan={colSpan}
    className={cn(
      'align-middle',
      dropIndicator && DROP_INDICATOR_BASE,
      dropIndicator === 'above' && 'after:top-0',
      dropIndicator === 'below' && 'after:-bottom-px',
    )}
    style={dropIndicator ? { overflow: 'visible' } : undefined}
  >
    {children}
  </Td>
);

interface TableRowProps<T extends RowData> {
  row: Row<DSTableFeatures, T>;
  ref?: Ref<HTMLTableRowElement>;
  'data-index'?: number;
}

const TableRowInner = <T extends RowData>({
  row,
  ref,
  'data-index': dataIndex,
}: TableRowProps<T>) => {
  const {
    table,
    expandingEnabled,
    activeRowId,
    isLoading,
    renderExpandedRow,
    stretch,
    hasSubRowGrouping,
    showEmptyGroups,
    allLeafColumns,
    renderFullWidthGroupRow,
    renderFullWidthRow,
    virtualized,
  } = useTableContext<T>();
  const testId = useTestId('row');
  const {
    canDnd,
    isDragging,
    setNodeRef,
    className: dndClassName,
    attributes,
    listeners,
  } = useRowDnd(row);
  const { activeId, overId } = useRowDndIndicator();
  const isGroupParent = useTableValue(() => isGroupRow(row, showEmptyGroups));
  const isSelected = useTableValue(() =>
    row.subRows.length > 0 ? row.getIsAllSubRowsSelected() : row.getIsSelected(),
  );
  const isExpanded = useTableValue(() => row.getIsExpanded());
  const cells = useTableValue(() => row.getVisibleCells());
  // A primitive, so a sort / selection change does not re-render every row
  // just because the row-model array changed identity.
  const isLastModelRow = useTableValue(() => {
    const rows = table.getRowModel().rows;
    return rows[rows.length - 1]?.id === row.id;
  });
  const isPreviewActive = activeRowId === row.id;
  // `renderGroupRow` (as `renderFullWidthGroupRow`) gets an element of its own,
  // recreated on every table state change, so it may call hooks.
  // `renderFullWidthRow` is called inline: its `undefined` means a regular row,
  // so the row needs the value. It must not call hooks (see its docs); it re-runs
  // on every table state change so the getters it reads stay fresh.
  const fullWidthContent = isGroupParent
    ? renderFullWidthGroupRow && (
        <ConsumerRender render={renderFullWidthGroupRow} arg={row} rev={table.state} />
      )
    : withTableState(table.state, () => renderFullWidthRow?.(row));
  const isFullWidth = fullWidthContent !== undefined;

  // The container frame draws the table's bottom edge, so the last row must
  // not draw its own bottom border (otherwise 1px + 1px stack into a 2px line).
  // Not "last" while a loading skeleton follows, and when the last row is
  // expanded the edge belongs to its expanded content, not to the row itself.
  const isLastTableRow = !isLoading && isLastModelRow;
  const hasExpandedContent = expandingEnabled && !!renderExpandedRow && isExpanded;
  const isLastRow = isLastTableRow && !hasExpandedContent;
  const isLastRowExpanded = isLastTableRow && hasExpandedContent;

  // Compose the external ref (virtualizer's measureElement or consumer ref) with dnd-kit's setNodeRef
  const composedRef = useCallback(
    (node: HTMLTableRowElement | null) => {
      if (canDnd) setNodeRef(node);
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as { current: HTMLTableRowElement | null }).current = node;
    },
    [canDnd, setNodeRef, ref],
  );

  if (isGroupParent) {
    const systemCells = cells.filter(c => SYSTEM_COLUMN_IDS.has(c.column.id));
    const dataCells = cells.filter(c => !SYSTEM_COLUMN_IDS.has(c.column.id));
    const firstDataCell = dataCells[0];

    // Make expanded group parent rows CSS-sticky so they pin instantly (no
    // frame delay). The JS overlay (StickyGroupParent, z-[21]) layers on top
    // for the push-up animation and virtualization fallback. Not in window
    // mode: the body sits in the horizontal scroll viewport, which never
    // scrolls vertically, so a sticky row there only sits low over its child.
    const stickyStyle =
      hasSubRowGrouping && isExpanded && virtualized !== 'window'
        ? {
            position: 'sticky' as const,
            top: allLeafColumns.some(c => c.columnDef.meta?.description?.type === 'text') ? 48 : 32,
            zIndex: 20,
          }
        : undefined;

    return (
      <>
        <Tr
          ref={composedRef}
          data-index={dataIndex}
          data-row-id={row.id}
          data-testid={testId}
          className='group/row'
          data-selected={isSelected || undefined}
          data-preview-active={isPreviewActive || undefined}
          aria-selected={isSelected || undefined}
          style={stickyStyle}
        >
          {systemCells.map(cell => (
            <TableBodyCell key={cell.id} cell={cell} disablePinnedShadow lastRow={isLastRow} />
          ))}
          {isFullWidth && (
            <TableFullWidthCell colSpan={dataCells.length} lastRow={isLastRow}>
              {fullWidthContent}
            </TableFullWidthCell>
          )}
          {!isFullWidth && firstDataCell && (
            <TableBodyCell
              cell={firstDataCell}
              className='border-r-0'
              disablePinnedShadow
              lastRow={isLastRow}
            />
          )}
          {/* Filler cells read their column width — recreated on every table state change. */}
          {withTableState(table.state, () =>
            (isFullWidth ? [] : dataCells)
              .slice(1)
              .map(cell => (
                <Td
                  key={cell.id}
                  className={cn(
                    'overlay border-b border-border-primary-light bg-bg-surface-2',
                    'group-hover/row:overlay-states-primary-hover group-data-[selected]/row:overlay-states-primary-active',
                    'group-has-[[data-state=open]]/row:overlay-states-primary-hover group-data-[preview-active]/row:overlay-states-primary-hover',
                    isLastRow && 'border-b-0',
                  )}
                  style={{ width: cell.column.getSize() }}
                  aria-hidden='true'
                />
              )),
          )}
          {!stretch && <Td pinned={false} lastRow={isLastRow} aria-hidden />}
        </Tr>
        {expandingEnabled && <TableRowExpanded row={row} lastRow={isLastRowExpanded} />}
      </>
    );
  }

  // Compute orange drop indicator position for this row.
  // When hovering over a row while dragging, the indicator shows where the
  // dragged row will be inserted: above if dragging downward-to-here,
  // below if dragging upward-to-here.
  let dropIndicator: 'above' | 'below' | undefined;
  if (overId === row.id && activeId != null && activeId !== row.id) {
    // `table` is a new value on every state change, so this read stays fresh.
    const modelRows = table.getRowModel().rows;
    const activeIndex = modelRows.findIndex(r => r.id === activeId);
    const overIndex = modelRows.findIndex(r => r.id === row.id);
    if (activeIndex !== -1 && overIndex !== -1) {
      dropIndicator = activeIndex < overIndex ? 'below' : 'above';
    }
  }

  return (
    <>
      <Tr
        ref={composedRef}
        data-index={dataIndex}
        data-row-id={row.id}
        data-testid={testId}
        className={cn('group/row', dndClassName)}
        data-selected={isSelected || undefined}
        data-preview-active={isPreviewActive || undefined}
        data-dragging={isDragging || undefined}
        aria-selected={isSelected || undefined}
        data-depth={row.depth > 0 ? row.depth : undefined}
      >
        {(isFullWidth ? cells.filter(c => SYSTEM_COLUMN_IDS.has(c.column.id)) : cells).map(cell => {
          const isDragHandleColumn = cell.column.id === TABLE_DRAG_HANDLE_COLUMN_ID;
          const isDragHandle = canDnd && isDragHandleColumn;
          return (
            <TableBodyCell
              key={cell.id}
              cell={cell}
              // A locked banner shows no grip — not even the disabled one.
              empty={isFullWidth && isDragHandleColumn && !canDnd}
              dragListeners={isDragHandle ? listeners : undefined}
              dragAttributes={isDragHandle ? attributes : undefined}
              disablePinnedShadow={isFullWidth}
              lastRow={isLastRow}
              dropIndicator={dropIndicator}
            />
          );
        })}
        {isFullWidth && (
          <TableFullWidthCell
            colSpan={cells.filter(c => !SYSTEM_COLUMN_IDS.has(c.column.id)).length}
            lastRow={isLastRow}
            dropIndicator={dropIndicator}
          >
            {fullWidthContent}
          </TableFullWidthCell>
        )}
        {!stretch && (
          <Td
            pinned={false}
            lastRow={isLastRow}
            aria-hidden
            className={cn(
              dropIndicator && DROP_INDICATOR_BASE,
              dropIndicator === 'above' && 'after:top-0',
              dropIndicator === 'below' && 'after:-bottom-px',
            )}
            style={dropIndicator ? { overflow: 'visible' } : undefined}
          />
        )}
      </Tr>
      {expandingEnabled && (
        <TableRowExpanded row={row} dndClassName={dndClassName} lastRow={isLastRowExpanded} />
      )}
    </>
  );
};

TableRowInner.displayName = 'TableRow';

export const TableRow = memo(TableRowInner) as typeof TableRowInner;
