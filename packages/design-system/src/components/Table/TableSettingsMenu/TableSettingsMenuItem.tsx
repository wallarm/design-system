import { useSortable } from '@dnd-kit/sortable';

import { GripVertical } from '../../../icons';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { Switch, SwitchControl, SwitchLabel, type SwitchProps } from '../../Switch';
import { useTableValue } from '../lib';
import { getDndStyles, TABLE_DND_TRANSITION } from '../lib/getDndStyles';
import { useTableContext } from '../TableContext';
import { useTableSettingsMenuContentContext } from './TableSettingsMenuContentContext';

export interface TableSettingsMenuItemProps extends Omit<
  SwitchProps,
  'checked' | 'onCheckedChange' | 'disabled' | 'children'
> {
  /** Column id from the table's column definitions. */
  columnId: string;
}

export const TableSettingsMenuItem = ({
  columnId,
  className,
  'data-testid': testIdProp,
  ...rest
}: TableSettingsMenuItemProps) => {
  const {
    masterColumnId,
    columnDndEnabled,
    columnGroups,
    table,
    deferColumnVisibility,
    defaultColumnVisibility,
  } = useTableContext();
  const { visibilityDraft, setVisibilityDraft } = useTableSettingsMenuContentContext();
  // Labeled-group mode is a flat, non-reorderable list (FilterInput pattern):
  // no drag handle, so the row loses the grip's left gutter.
  const grouped = !!columnGroups;
  const slotTestId = useTestId('settings-menu-item');
  const switchTestId = useTestId(`settings-menu-item-${columnId}`, testIdProp);

  const column = table.getColumn(columnId);
  const isTableVisible = useTableValue(() => column?.getIsVisible() ?? false);
  const isVisible =
    visibilityDraft.toggles[columnId] ??
    (visibilityDraft.fromDefault ? defaultColumnVisibility?.[columnId] !== false : isTableVisible);
  const canHide = useTableValue(() => column?.getCanHide() ?? false);

  const isMasterColumn = column?.id === masterColumnId;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: columnId,
    disabled: isMasterColumn || !columnDndEnabled,
    transition: TABLE_DND_TRANSITION,
  });

  // Guard against a consumer-supplied override that targets a non-existent column.
  if (!column) return null;

  const header = typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id;

  const dnd = getDndStyles({
    canDnd: !isMasterColumn && columnDndEnabled,
    isDragging,
    transform,
    transition,
  });

  return (
    <div
      ref={setNodeRef}
      style={dnd.style}
      data-testid={slotTestId}
      className={cn(
        'relative flex w-full items-center rounded-6 py-6 pr-8',
        grouped ? 'pl-8' : 'pl-20',
        'transition-colors hover:bg-states-primary-hover',
        dnd.className,
        'data-disabled:pointer-events-none data-disabled:opacity-50',
      )}
      data-disabled={isMasterColumn || undefined}
    >
      {!grouped && (
        <span
          className={cn(
            'absolute top-1/2 left-4 -translate-y-1/2 cursor-grab text-icon-secondary hover:text-icon-primary active:cursor-grabbing data-disabled:pointer-events-none data-disabled:opacity-50',
          )}
          {...attributes}
          {...listeners}
          data-disabled={isMasterColumn || !columnDndEnabled || undefined}
        >
          <GripVertical size='sm' />
        </span>
      )}

      <Switch
        {...rest}
        data-testid={switchTestId}
        className={cn('flex-1', className)}
        checked={isVisible}
        onCheckedChange={details =>
          deferColumnVisibility
            ? setVisibilityDraft({
                ...visibilityDraft,
                toggles: { ...visibilityDraft.toggles, [columnId]: details.checked },
              })
            : column.toggleVisibility(details.checked)
        }
        disabled={isMasterColumn || !canHide}
      >
        <SwitchLabel className={cn('flex-1 truncate')}>{header}</SwitchLabel>
        <SwitchControl />
      </Switch>
    </div>
  );
};

TableSettingsMenuItem.displayName = 'TableSettingsMenuItem';
