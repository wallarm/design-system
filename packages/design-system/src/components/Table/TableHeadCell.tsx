import { useLayoutEffect, useState } from 'react';

import { flexRender, type Header, type RowData } from '@tanstack/react-table';

import { useScrollEdges } from '../../hooks/useScrollEdges';
import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { HStack, VStack } from '../Stack';
import { Text } from '../Text';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import {
  ConsumerRender,
  type DSTableFeatures,
  getAlignClass,
  type HeadCellOverride,
  HeadCellOverrideContext,
  TABLE_EXPAND_COLUMN_ID,
  TABLE_SELECT_COLUMN_ID,
  useColumnDnd,
  useColumnPinning,
  useTableValue,
} from './lib';
import { Th } from './primitives';
import { TableColumnMenu } from './TableColumnMenu';
import { useTableContext } from './TableContext';
import { TableResizeHandler } from './TableResizeHandler';
import { TableScrollHandlerSlot } from './TableScrollHandlerSlot';
import { TableSortHandler } from './TableSortHandler';

interface TableHeadCellProps<T extends RowData> {
  header: Header<DSTableFeatures, T, unknown>;
  hasTextDescription?: boolean;
}

export const TableHeadCell = <T extends RowData>({
  header,
  hasTextDescription,
}: TableHeadCellProps<T>) => {
  const ctx = useTableContext<T>();
  const testId = useTestId('head-cell');
  const {
    table,
    sortingEnabled,
    resizingEnabled,
    pinningEnabled,
    visibilityEnabled,
    columnDndEnabled,
    masterColumnId,
    containerRef,
  } = ctx;

  const { column } = header;
  const isMasterColumn = column.id === masterColumnId;
  const meta = column.columnDef.meta;

  const isLastColumn = useTableValue(() => column.getIsLastColumn());
  const hasSettingsMenu = visibilityEnabled || columnDndEnabled;
  const canSort = useTableValue(() => sortingEnabled && column.getCanSort());
  const canResize = useTableValue(
    () => resizingEnabled && column.getCanResize() && !column.getIsLastColumn(),
  );
  const isNotBasicColumn =
    column.columnDef.id === TABLE_SELECT_COLUMN_ID ||
    column.columnDef.id === TABLE_EXPAND_COLUMN_ID;

  const canPin = useTableValue(() => pinningEnabled && column.getCanPin());
  const canHide = useTableValue(() => visibilityEnabled && column.getCanHide());
  const hasMenu =
    isNotBasicColumn || isMasterColumn ? false : canPin || canHide || columnDndEnabled;

  const sortDirection = useTableValue(() => column.getIsSorted());
  const size = useTableValue(() => header.getSize());

  const { isPinned, pinningStyles, lastPinnedLeft: lastLeft } = useColumnPinning(column);

  const { canDnd, isDragging, setNodeRef, dndStyle, dndClassName, attributes, listeners } =
    useColumnDnd(column);
  const { hasOverflow } = useScrollEdges(containerRef, { enabled: isMasterColumn });

  // A function header is consumer code that may call hooks, read context or
  // read column getters: an element of its own, recreated on every table state
  // change. The function is a prop, not the element type, so a new function
  // (columns defined inline) does not remount the header.
  const headerDef = column.columnDef.header;
  const isFunctionHeader = typeof headerDef === 'function';
  const headerCtx = header.getContext();

  // A `<TableSortTrigger>` / `<TableColumnMenu>` in the consumer header
  // registers itself (useHeadCellOverride, a layout effect) and replaces the
  // default one. Until this cell's first layout effect — which runs after its
  // children's — a function header is laid out as if it rendered both: no
  // defaults and no title styling. The re-render it triggers happens before
  // the first paint and does not move the header in the tree (see below).
  const [customSortTriggers, setCustomSortTriggers] = useState(0);
  const [customColumnMenus, setCustomColumnMenus] = useState(0);
  const [registrationsKnown, setRegistrationsKnown] = useState(!isFunctionHeader);
  // oxlint-disable-next-line react/set-state-in-effect -- must run after the children's layout effects (their override registrations), before the first paint; not derivable in render.
  useLayoutEffect(() => setRegistrationsKnown(true), []);
  const registerOverride = (kind: HeadCellOverride) => {
    const setCount = kind === 'sort' ? setCustomSortTriggers : setCustomColumnMenus;
    setCount(n => n + 1);
    return () => setCount(n => n - 1);
  };
  const hasCustomSortTrigger = !registrationsKnown || customSortTriggers > 0;
  const hasCustomColumnMenu = !registrationsKnown || customColumnMenus > 0;

  const content = (
    <HeadCellOverrideContext.Provider value={registerOverride}>
      {isFunctionHeader ? (
        <ConsumerRender render={headerDef} arg={headerCtx} rev={table.state} />
      ) : (
        flexRender(headerDef, headerCtx)
      )}
    </HeadCellOverrideContext.Provider>
  );
  const alignClass = getAlignClass(meta);
  const isRightAligned = alignClass === 'text-right';

  const description = meta?.description;
  const isTextDescription = description?.type === 'text';
  const isTooltipDescription = description?.type === 'tooltip';
  const ariaSort =
    sortDirection === 'asc' ? 'ascending' : sortDirection === 'desc' ? 'descending' : undefined;

  // `content` keeps one tree position whether or not the header renders its
  // own parts: moving it would remount the consumer header (its state reset,
  // its effects run again). With custom parts the wrappers only drop out of
  // layout (`contents`), so the parts sit in the VStack as before.
  const hasCustomParts = hasCustomSortTrigger || hasCustomColumnMenu;
  const titleNode = (
    <div
      className={cn(
        // Text size='xs' weight='medium' truncate — a div: custom parts are not phrasing content.
        hasCustomParts
          ? 'contents'
          : 'truncate font-sans-display text-xs font-medium break-words text-inherit',
        isTooltipDescription && !hasCustomParts && 'underline decoration-dashed underline-offset-2',
      )}
    >
      {content}
    </div>
  );

  return (
    <Th
      ref={canDnd ? setNodeRef : undefined}
      data-testid={testId}
      className={cn(
        'group',
        dndClassName,
        hasTextDescription ? 'py-8 align-top' : 'align-middle',
        alignClass,
        isRightAligned && 'pr-16 pl-4',
        isLastColumn && hasSettingsMenu && 'pr-[44px]',
        meta?.headerClassName,
      )}
      interactive={canSort || hasMenu}
      sorted={!!sortDirection}
      pinned={isPinned === 'start'}
      lastPinnedLeft={lastLeft}
      draggable={canDnd}
      dragging={isDragging}
      style={{
        ...pinningStyles,
        ...dndStyle,
        width: size,
      }}
      colSpan={header.colSpan}
      aria-sort={ariaSort}
      {...(canDnd ? { ...listeners, ...attributes } : {})}
      // Announced as a column header, not "sortable"; its keyboard path is the column menu, not dnd-kit's.
      aria-roledescription={undefined}
      aria-describedby={undefined}
    >
      {isNotBasicColumn && content}

      {!header.isPlaceholder && !isNotBasicColumn && (
        <HStack
          align={isTextDescription ? 'start' : 'center'}
          justify={isRightAligned ? (hasMenu ? 'between' : 'end') : undefined}
        >
          {isRightAligned && hasMenu && !hasCustomColumnMenu && <TableColumnMenu column={column} />}

          <VStack gap={0} align={isRightAligned ? 'end' : undefined}>
            <HStack gap={2} className={cn(hasCustomParts && 'contents')}>
              {isRightAligned && canSort && !hasCustomParts && <TableSortHandler header={header} />}

              {isTooltipDescription ? (
                <Tooltip disabled={hasCustomParts}>
                  <TooltipTrigger asChild>{titleNode}</TooltipTrigger>
                  <TooltipContent>{description.content}</TooltipContent>
                </Tooltip>
              ) : (
                titleNode
              )}

              {!isRightAligned && canSort && !hasCustomParts && (
                <TableSortHandler header={header} />
              )}
            </HStack>

            {isTextDescription && (
              <Text size='xs' weight='regular' color='secondary' truncate>
                {description.content}
              </Text>
            )}
          </VStack>

          {!isRightAligned && hasMenu && !hasCustomColumnMenu && (
            <span className='ml-auto inline-flex'>
              <TableColumnMenu column={column} />
            </span>
          )}

          {isMasterColumn && hasOverflow && <TableScrollHandlerSlot />}
        </HStack>
      )}

      {canResize && <TableResizeHandler header={header} />}
    </Th>
  );
};

TableHeadCell.displayName = 'TableHeadCell';
