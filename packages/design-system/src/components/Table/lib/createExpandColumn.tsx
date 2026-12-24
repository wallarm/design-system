import type { ColumnDef, RowData } from '@tanstack/react-table';

import { ChevronRight } from '../../../icons';
import { cn } from '../../../utils/cn';
import { ToggleButton } from '../../ToggleButton';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../Tooltip';
import { TABLE_EXPAND_COLUMN_ID, TABLE_EXPAND_COLUMN_WIDTH } from './constants';
import type { DSTableFeatures } from './dsTableFeatures';

/**
 * Creates an expand/collapse column for use in Table.
 * Automatically injected by Table when `renderExpandedRow` is provided, or
 * with `groupExpandColumn` in sub-row grouping mode — where every row can
 * expand, so `groupsOnly` limits the toggle to rows that have sub-rows.
 */
export const createExpandColumn = <T extends RowData>({
  groupsOnly = false,
}: {
  groupsOnly?: boolean;
} = {}): ColumnDef<DSTableFeatures, T, unknown> => ({
  id: TABLE_EXPAND_COLUMN_ID,
  size: TABLE_EXPAND_COLUMN_WIDTH,
  minSize: TABLE_EXPAND_COLUMN_WIDTH,
  maxSize: TABLE_EXPAND_COLUMN_WIDTH,
  enableSorting: false,
  enableResizing: false,
  enableHiding: false,
  enablePinning: false,
  meta: {
    headerClassName: 'px-4 py-6',
    cellClassName: 'px-4 py-6 has-[>_[data-state=open]]:ring-0',
  },
  header: () => null,
  cell: ({ row }) => {
    if (!row.getCanExpand() || (groupsOnly && row.subRows.length === 0)) return null;

    const expanded = row.getIsExpanded();

    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <ToggleButton
            variant='ghost'
            color='neutral'
            size='small'
            active={false}
            onToggle={row.getToggleExpandedHandler()}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse row' : 'Expand row'}
          >
            <ChevronRight
              className={cn(
                'transition-[rotate] duration-panel ease-panel motion-reduce:transition-none',
                expanded && 'rotate-90',
              )}
            />
          </ToggleButton>
        </TooltipTrigger>
        <TooltipContent>{expanded ? 'Collapse' : 'Expand'}</TooltipContent>
      </Tooltip>
    );
  },
});
