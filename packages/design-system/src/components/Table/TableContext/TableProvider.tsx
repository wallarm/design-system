import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import {
  type ColumnDef,
  type ColumnOrderState,
  type ColumnPinningState,
  type ColumnSizingState,
  type ColumnVisibilityState,
  type ExpandedState,
  type GroupingState,
  type OnChangeFn,
  type Row,
  type RowData,
  type RowSelectionState,
  type SortingState,
  useTable,
} from '@tanstack/react-table';

import { useControlled, useIsKeyPressed } from '../../../hooks';
import { useTableState } from '../hooks';
import {
  createColumnDndStyles,
  createDragHandleColumn,
  createExpandColumn,
  createSelectionColumn,
  type DSTableFeatures,
  dsTableFeatures,
  TABLE_DRAG_HANDLE_COLUMN_ID,
  TABLE_EXPAND_COLUMN_ID,
  TABLE_MIN_COLUMN_WIDTH,
  TABLE_SELECT_COLUMN_ID,
  TABLE_SKELETON_ROWS,
  TABLE_VIRTUALIZATION_OVERSCAN,
} from '../lib';
import type { TableColumnPinningState } from '../types';
import { TableContext } from './TableContext';
import type { TableContextValue, TableProviderProps, TableVirtualizerInstance } from './types';

// Column value types differ per column and V is invariant (callback params), so a
// mixed column list needs `any` — the same erasure as TanStack's `ColumnDef<T, any>`.
// oxlint-disable-next-line typescript/no-explicit-any -- heterogeneous column value types
type AnyValueColumnDef<T extends RowData> = ColumnDef<DSTableFeatures, T, any>;

/**
 * Snapshots the DS's public {left, right} pinning state into TanStack's real
 * {start, end} shape, enforcing always-pinned columns at the front of `start`.
 * Shared by `handleColumnPinningChange`'s `prevTanStackShape` and the
 * `state.columnPinning` passed to `useTable()` — both must read the exact same
 * "current pinning state" snapshot, or `prev` inside an updater function stops
 * matching what was actually rendered and pinning silently desyncs.
 */
const toTanStackPinning = (
  p: TableColumnPinningState | undefined,
  pinnedLeft: string[],
): ColumnPinningState => ({
  start: [...pinnedLeft, ...(p?.left ?? []).filter(id => !pinnedLeft.includes(id))],
  end: p?.right ?? [],
});

export const TableProvider = <T extends RowData>(props: TableProviderProps<T>) => {
  const {
    data,
    columns,
    isLoading = false,
    isLoadingPrevious = false,
    skeletonCount = TABLE_SKELETON_ROWS,
    children,
    getRowId,

    sorting: sortingProp,
    onSortingChange,
    manualSorting = false,
    rowSelection: rowSelectionProp,
    onRowSelectionChange,
    enableSelectAllRows = true,
    onSelectAllRows,
    columnSizing: columnSizingProp,
    onColumnSizingChange,
    columnPinning: columnPinningProp,
    onColumnPinningChange,
    columnOrder: columnOrderProp,
    onColumnOrderChange,
    grouping: groupingProp,
    onGroupingChange,
    expanded: expandedProp,
    onExpandedChange,
    renderGroupRow,
    groupRowSpan = 'master',
    groupExpandColumn = false,
    getSubRows,
    showEmptyGroups = false,
    renderExpandedRow,
    columnVisibility: columnVisibilityProp,
    onColumnVisibilityChange,
    defaultColumnVisibility,
    defaultColumnOrder,
    columnGroups,
    virtualized,
    stretch = true,
    estimateRowHeight,
    overscan = TABLE_VIRTUALIZATION_OVERSCAN,
    onEndReached,
    onEndReachedThreshold,
    onStartReached,
    onStartReachedThreshold,
    initialScrollToRowId,
    onRowReorder,
    getRowCanDrag,
    renderFullWidthRow,
    onMasterCellClick,
    activeRowId: activeRowIdProp,
    onSettingsOpenChange,
    deferColumnVisibility = false,
  } = props;

  const masterCellActiveRowId = activeRowIdProp ?? null;

  // Feature detection
  const sortingEnabled = !!onSortingChange;
  const selectionEnabled = !!onRowSelectionChange;
  const resizingEnabled = !!onColumnSizingChange;
  const pinningEnabled = !!columnPinningProp || !!onColumnPinningChange;
  const columnDndEnabled = !!onColumnOrderChange;
  const groupingEnabled = !!groupingProp || !!onGroupingChange;
  const subRowGroupingEnabled = !!renderGroupRow && !!getSubRows;
  const rowDndEnabled = !!onRowReorder;
  const expandingEnabled = !!renderExpandedRow || !!onExpandedChange || subRowGroupingEnabled;
  const visibilityEnabled = !!onColumnVisibilityChange;
  // Sub-row grouping hands the toggle to `renderGroupRow` unless asked to keep the column.
  const expandColumnEnabled = expandingEnabled && (!subRowGroupingEnabled || groupExpandColumn);

  // Auto-inject selection / expand columns based on enabled features
  // Also mark first user column as master column: non-pinnable, non-hideable
  // Auto-detect sortType from data when not explicitly set
  const mergedColumns = useMemo<AnyValueColumnDef<T>[]>(() => {
    const cols = columns as AnyValueColumnDef<T>[];
    const prefix: AnyValueColumnDef<T>[] = [];

    if (expandColumnEnabled) {
      prefix.push(createExpandColumn<T>({ groupsOnly: subRowGroupingEnabled }));
    }

    if (selectionEnabled) {
      prefix.push(createSelectionColumn<T>());
    }

    if (rowDndEnabled) {
      prefix.push(createDragHandleColumn<T>());
    }

    // Auto-detect sortType from data values for accessor columns
    const firstRow = data[0] as Record<string, unknown> | undefined;
    const withAutoMeta = cols.map(col => {
      if (!firstRow || !('accessorKey' in col) || col.meta?.sortType) return col;
      const value = firstRow[col.accessorKey as string];
      if (typeof value === 'number') {
        return { ...col, meta: { ...col.meta, sortType: 'number' as const } };
      }
      return col;
    });

    const masterOverrides = { enableColumnPinning: false, enableHiding: false };

    if (prefix.length === 0) {
      // Mark only the first user column as master
      if (withAutoMeta.length > 0) {
        return [
          { ...withAutoMeta[0], ...masterOverrides },
          ...withAutoMeta.slice(1),
        ] as AnyValueColumnDef<T>[];
      }
      return withAutoMeta;
    }

    // Mark first user column as master column
    const userCols =
      withAutoMeta.length > 0
        ? withAutoMeta.map((col, index) => (index === 0 ? { ...col, ...masterOverrides } : col))
        : withAutoMeta;

    return [...prefix, ...userCols] as AnyValueColumnDef<T>[];
  }, [columns, data, selectionEnabled, expandColumnEnabled, subRowGroupingEnabled, rowDndEnabled]);

  // Master column ID — first data column (not _selection or _expand)
  const masterColumnId = useMemo<string | null>(() => {
    if (columns.length === 0) return null;
    const firstCol = columns[0];
    if (!firstCol) return null;
    return ('accessorKey' in firstCol ? String(firstCol.accessorKey) : firstCol.id) ?? null;
  }, [columns]);

  // IDs of columns that must always stay pinned left
  const alwaysPinnedLeft = useMemo(() => {
    const ids: string[] = [];
    if (expandColumnEnabled) ids.push(TABLE_EXPAND_COLUMN_ID);
    if (selectionEnabled) ids.push(TABLE_SELECT_COLUMN_ID);
    if (rowDndEnabled) ids.push(TABLE_DRAG_HANDLE_COLUMN_ID);
    if (masterColumnId) ids.push(masterColumnId);
    return ids;
  }, [masterColumnId, expandColumnEnabled, selectionEnabled, rowDndEnabled]);

  // Combined controlled/uncontrolled state + TanStack updater handlers
  const [sorting, handleSortingChange] = useTableState<SortingState>(
    sortingProp,
    [],
    onSortingChange,
  );
  const [rowSelection, handleRowSelectionChange] = useTableState<RowSelectionState>(
    // v9's RowSelectionState is Record<string, true> (selection is tracked by key
    // presence); the DS's public prop/callback stay the looser Record<string,
    // boolean> shape for backwards compatibility. A stray `false` entry behaves
    // identically to an absent one downstream, so this narrowing is safe.
    rowSelectionProp as RowSelectionState | undefined,
    {},
    onRowSelectionChange as OnChangeFn<RowSelectionState> | undefined,
  );
  const [columnSizing, handleColumnSizingChange] = useTableState<ColumnSizingState>(
    columnSizingProp,
    {},
    onColumnSizingChange,
  );
  const [columnOrder, handleColumnOrderChange] = useTableState<ColumnOrderState>(
    columnOrderProp,
    defaultColumnOrder ?? [],
    onColumnOrderChange,
  );
  const [grouping, handleGroupingChange] = useTableState<GroupingState>(
    groupingProp,
    [],
    onGroupingChange,
  );
  const [expanded, handleExpandedChange] = useTableState<ExpandedState>(
    expandedProp,
    {},
    onExpandedChange,
  );
  const [columnVisibility, handleColumnVisibilityChange] = useTableState<ColumnVisibilityState>(
    columnVisibilityProp,
    defaultColumnVisibility ?? {},
    onColumnVisibilityChange,
  );

  // Pinning needs useControlled separately — custom logic enforces always-pinned columns.
  // Internal storage stays in the DS's public {left, right} shape; only the
  // value passed to useTable() and the updater TanStack calls back with use
  // TanStack's real {start, end} shape (see handleColumnPinningChange below).
  const [columnPinning, setColumnPinningInternal] = useControlled<TableColumnPinningState>({
    controlled: columnPinningProp,
    default: {},
  });

  const handleColumnPinningChange = useCallback(
    (updater: ColumnPinningState | ((prev: ColumnPinningState) => ColumnPinningState)) => {
      const prevTanStackShape = toTanStackPinning(columnPinning, alwaysPinnedLeft);
      const newValue = typeof updater === 'function' ? updater(prevTanStackShape) : updater;
      const enforcedStart = [
        ...alwaysPinnedLeft,
        ...newValue.start.filter(id => !alwaysPinnedLeft.includes(id)),
      ];
      const enforced: TableColumnPinningState = { left: enforcedStart, right: newValue.end };
      setColumnPinningInternal(enforced);
      onColumnPinningChange?.(enforced);
    },
    [columnPinning, setColumnPinningInternal, onColumnPinningChange, alwaysPinnedLeft],
  );

  // Direct column order setter for DnD and settings menu.
  // Enforces always-pinned columns stay at the beginning in their original order.
  const setColumnOrder = useCallback(
    (newOrder: string[]) => {
      const rest = newOrder.filter(id => !alwaysPinnedLeft.includes(id));
      handleColumnOrderChange([...alwaysPinnedLeft, ...rest]);
    },
    [handleColumnOrderChange, alwaysPinnedLeft],
  );

  // TanStack Table instance
  const table = useTable<DSTableFeatures, T>({
    features: dsTableFeatures,
    data,
    columns: mergedColumns,
    getRowId,
    getSubRows,
    manualSorting,
    state: {
      sorting: sorting ?? [],
      rowSelection: rowSelection ?? {},
      columnSizing: columnSizing ?? {},
      columnPinning: toTanStackPinning(columnPinning, alwaysPinnedLeft),
      columnOrder: columnOrder ?? [],
      grouping: grouping ?? [],
      expanded: expanded ?? {},
      columnVisibility: columnVisibility ?? {},
    },
    onSortingChange: sortingEnabled ? handleSortingChange : undefined,
    onRowSelectionChange: selectionEnabled ? handleRowSelectionChange : undefined,
    onColumnSizingChange: resizingEnabled ? handleColumnSizingChange : undefined,
    onColumnPinningChange: pinningEnabled ? handleColumnPinningChange : undefined,
    onColumnOrderChange: columnDndEnabled ? handleColumnOrderChange : undefined,
    onGroupingChange: groupingEnabled ? handleGroupingChange : undefined,
    onExpandedChange: expandingEnabled ? handleExpandedChange : undefined,
    onColumnVisibilityChange: visibilityEnabled ? handleColumnVisibilityChange : undefined,
    enableSorting: sortingEnabled,
    enableRowSelection: selectionEnabled,
    enableColumnResizing: resizingEnabled,
    enableColumnPinning: true, // Always true — auto-pinned columns require it
    enableGrouping: groupingEnabled,
    enableExpanding: expandingEnabled,
    // Expanded state is consumer-controlled (external `expanded` + `onExpandedChange`),
    // but we never pass `initialState.expanded`. TanStack's default auto-reset
    // (`!manualExpanding`) fires on every data change and resets to that missing
    // initial state — i.e. `{}` — which collapses all groups the moment a
    // revalidation delivers fresh data. Keep the consumer's state authoritative.
    ...(expandingEnabled ? { autoResetExpanded: false } : {}),
    ...(expandingEnabled && (renderExpandedRow || subRowGroupingEnabled)
      ? { getRowCanExpand: () => true }
      : {}),
    enableHiding: visibilityEnabled,
    columnResizeMode: 'onChange',
    defaultColumn: {
      minSize: TABLE_MIN_COLUMN_WIDTH,
    },
  });

  // Pre-computed leaf columns — avoids per-cell getAllLeafColumns() calls
  const allLeafColumns = table.getAllLeafColumns();

  // Refs (stable across renders)
  const lastSelectedRowIndexRef = useRef<number | null>(null);
  const shiftKeyRef = useIsKeyPressed('Shift');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const headerScrollRef = useRef<HTMLDivElement | null>(null);
  const [columnDndStyles] = useState(createColumnDndStyles);
  const tbodyRef = useRef<HTMLTableSectionElement | null>(null);
  const virtualizerRef = useRef<TableVirtualizerInstance | null>(null);

  // Context value
  const contextValue: TableContextValue<T> = useMemo(
    () => ({
      table,
      isLoading,
      isLoadingPrevious,
      skeletonCount,
      sortingEnabled,
      selectionEnabled,
      resizingEnabled,
      pinningEnabled,
      columnDndEnabled,
      rowDndEnabled,
      groupingEnabled,
      expandingEnabled,
      visibilityEnabled,
      hasSubRowGrouping: !!getSubRows,
      showEmptyGroups,
      virtualized,
      stretch,
      renderExpandedRow: renderExpandedRow as
        | ((row: Row<DSTableFeatures, T>) => ReactNode)
        | undefined,
      estimateRowHeight,
      overscan,
      allLeafColumns,
      defaultColumnVisibility,
      defaultColumnOrder,
      columnGroups,
      setColumnOrder,
      alwaysPinnedLeft,
      masterColumnId,
      lastSelectedRowIndexRef,
      shiftKeyRef,
      selectAllRowsEnabled: enableSelectAllRows,
      onSelectAllRows,
      containerRef,
      headerScrollRef,
      columnDndStyles,
      tbodyRef,
      virtualizerRef,
      onEndReached,
      onEndReachedThreshold,
      onStartReached,
      onStartReachedThreshold,
      initialScrollToRowId,
      onRowReorder,
      getRowCanDrag: getRowCanDrag as TableContextValue<T>['getRowCanDrag'],
      renderFullWidthGroupRow: (groupRowSpan === 'full'
        ? renderGroupRow
        : undefined) as TableContextValue<T>['renderFullWidthGroupRow'],
      renderFullWidthRow: renderFullWidthRow as TableContextValue<T>['renderFullWidthRow'],
      onMasterCellClick,
      activeRowId: masterCellActiveRowId,
      onSettingsOpenChange,
      deferColumnVisibility,
    }),
    [
      table,
      columnDndStyles,
      isLoading,
      isLoadingPrevious,
      skeletonCount,
      sortingEnabled,
      selectionEnabled,
      resizingEnabled,
      pinningEnabled,
      columnDndEnabled,
      rowDndEnabled,
      groupingEnabled,
      expandingEnabled,
      visibilityEnabled,
      getSubRows,
      showEmptyGroups,
      virtualized,
      stretch,
      renderExpandedRow,
      estimateRowHeight,
      overscan,
      allLeafColumns,
      defaultColumnVisibility,
      defaultColumnOrder,
      columnGroups,
      setColumnOrder,
      alwaysPinnedLeft,
      masterColumnId,
      shiftKeyRef,
      onEndReached,
      onEndReachedThreshold,
      onStartReached,
      onStartReachedThreshold,
      initialScrollToRowId,
      onRowReorder,
      getRowCanDrag,
      groupRowSpan,
      renderGroupRow,
      renderFullWidthRow,
      masterCellActiveRowId,
      onMasterCellClick,
      onSettingsOpenChange,
      deferColumnVisibility,
      enableSelectAllRows,
      onSelectAllRows,
    ],
  );

  // Escape handler — deselect all (scoped to table container)
  useEffect(() => {
    if (!selectionEnabled) return;
    const container = containerRef.current;
    if (!container) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        table.resetRowSelection();
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => container.removeEventListener('keydown', handleKeyDown);
  }, [selectionEnabled, table]);

  // DnD setup for column reordering
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      // The leaf columns come in the order the table draws them: a stored order
      // may name only some (a reset keeps just the pinned ones).
      const currentOrder = table.getAllLeafColumns().map(c => c.id);

      const oldIndex = currentOrder.indexOf(String(active.id));
      const newIndex = currentOrder.indexOf(String(over.id));
      const newOrder = arrayMove(currentOrder, oldIndex, newIndex);
      setColumnOrder(newOrder);
    },
    [table, setColumnOrder],
  );

  // Column IDs for DnD — exclude always-pinned so they don't shift visually
  const columnIds = columnDndEnabled
    ? allLeafColumns.filter(c => !alwaysPinnedLeft.includes(c.id)).map(c => c.id)
    : [];

  return (
    <TableContext.Provider value={contextValue}>
      <DndContext
        sensors={columnDndEnabled ? sensors : undefined}
        collisionDetection={columnDndEnabled ? closestCenter : undefined}
        onDragEnd={columnDndEnabled ? handleDragEnd : undefined}
      >
        <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
          {children}
        </SortableContext>
      </DndContext>
    </TableContext.Provider>
  );
};
