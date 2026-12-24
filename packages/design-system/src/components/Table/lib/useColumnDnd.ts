import { type CSSProperties, useLayoutEffect } from 'react';

import { useSortable } from '@dnd-kit/sortable';
import type { Column, RowData } from '@tanstack/react-table';

import { useTableContext } from '../TableContext/useTableContext';
import type { DSTableFeatures } from './dsTableFeatures';
import { getDndStyles, TABLE_DND_TRANSITION } from './getDndStyles';
import { useTableValue } from './tableReactivity';

type UseSortableReturn = ReturnType<typeof useSortable>;

interface UseColumnDndResult {
  canDnd: boolean;
  isDragging: boolean;
  setNodeRef: UseSortableReturn['setNodeRef'];
  dndStyle: CSSProperties;
  dndClassName: string;
  attributes: UseSortableReturn['attributes'];
  listeners: UseSortableReturn['listeners'];
}

/** For the header cell only: it is the one node of the column dnd-kit knows. */
export const useColumnDnd = <T extends RowData>(
  column: Column<DSTableFeatures, T, unknown>,
): UseColumnDndResult => {
  const { columnDndEnabled, alwaysPinnedLeft, columnDndStyles } = useTableContext<T>();
  const isPinned = useTableValue(() => column.getIsPinned());
  const isResizing = useTableValue(() => column.getIsResizing());

  const canDnd =
    columnDndEnabled && !isPinned && !alwaysPinnedLeft.includes(column.id) && !isResizing;

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: column.id,
    disabled: !canDnd,
    transition: TABLE_DND_TRANSITION,
    // A column header, not dnd-kit's button: it adds no aria-pressed while dragging then.
    attributes: { role: 'columnheader', tabIndex: -1 },
  });

  const dndStyle = getDndStyles({ canDnd, isDragging, transform, transition });
  // The column's body cells follow it through useColumnDndStyle.
  useLayoutEffect(() => columnDndStyles.set(column.id, dndStyle));

  return {
    canDnd,
    isDragging,
    setNodeRef,
    dndStyle: dndStyle.style,
    dndClassName: dndStyle.className,
    attributes,
    listeners,
  };
};
