// TanStack Table's objects stay the same while their getters change, which React Compiler would
// memoize: this file reads them in render, so it opts out (the DS Table uses `useTableValue`).
'use no memo';

import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  type ColumnDef,
  columnResizingFeature,
  columnSizingFeature,
  flexRender,
  type Header,
  type RowData,
  type RowSelectionState,
  rowSelectionFeature,
  type Table,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import {
  autoPosition,
  bindSizeHandle,
  createKeySelection,
  createLoadMore,
  type ListStatus,
  pushLayer,
  type VirtualReference,
} from '@wallarm-org/behaviors';
import { Portal, useVirtualizer } from '@wallarm-org/behaviors/react';
import { cn, tableBodyCellRecipe, tableHeadCellRecipe } from '../../../recipes';

// A data table on TanStack Table (the data core: columns, sizing, selection state) with the
// interactions on behaviors: the page scrolls the rows (`useVirtualizer` on the scrolling element,
// `scrollMargin` the rows' offset), a previous page loads at the top (`createLoadMore` with
// `edge: 'start'`) and keeps the rows in view still (`virtualizer.prepend()`), Shift-click ranges
// take the pressed row's new state (`createKeySelection`, `toggle`), a column's edge is a keyboard
// separator (`bindSizeHandle`), and the action bar sits on a virtual anchor (`autoPosition`: the
// table's visible bottom edge) with Escape through the layer stack (`pushLayer`).

const ROW_HEIGHT = 40;

const features = tableFeatures({ rowSelectionFeature, columnSizingFeature, columnResizingFeature });
type Features = typeof features;

/** A column of a `DataTable`. */
export type DataTableColumn<T extends RowData> = ColumnDef<Features, T>;

interface DataTableContextValue<T extends RowData> {
  table: Table<Features, T>;
  rowSelection: RowSelectionState;
  clear(): void;
  /** The `<table>`, the action bar's anchor. */
  host: { current: HTMLTableElement | null };
  /** Derives a part's test id from the table's. */
  tid(slot: string): string | undefined;
}

const DataTableContext = createContext<DataTableContextValue<RowData> | null>(null);

const useDataTable = <T extends RowData>() => {
  const value = useContext(DataTableContext) as DataTableContextValue<T> | null;
  if (!value) throw new Error('DataTable parts must be used inside <DataTable>.');
  return value;
};

export interface DataTableProps<T extends RowData> {
  /** The rows, oldest first; a previous page goes in at the start. */
  rows: T[];
  columns: ColumnDef<Features, T>[];
  getRowId: (row: T) => string;
  /** Loads the page before the first row. Nothing loads while it's undefined. */
  onLoadPrevious?: () => void;
  /** Where the previous page stands. */
  status?: ListStatus;
  /** The row to show at the top on mount, so the start edge isn't reached at once. */
  initialRow?: number;
  'aria-label': string;
  /** The base of the parts' test ids (`<id>--table`, `--row-<id>`, `--select-<id>`, `--resize-<column>`, `--action-bar`). */
  'data-testid'?: string;
  /** The action bar, shown while rows are selected. */
  children?: ReactNode;
}

/** The checkbox column: a press toggles the row, Shift-press the range from the last pressed row. */
export function selectColumn<T extends RowData>(): ColumnDef<Features, T> {
  return {
    id: 'select',
    size: 48,
    enableResizing: false,
    header: ({ table }) => <SelectAll table={table} />,
    cell: ({ row }) => <SelectRow id={row.id} />,
  };
}

function SelectAll<T extends RowData>({ table }: { table: Table<Features, T> }) {
  const ref = useRef<HTMLInputElement>(null);
  const { tid } = useDataTable();
  const some = table.getIsSomeRowsSelected();
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = some;
  }, [some]);
  return (
    <input
      ref={ref}
      type='checkbox'
      data-testid={tid('select-all')}
      aria-label='Select all rows'
      checked={table.getIsAllRowsSelected()}
      onChange={table.getToggleAllRowsSelectedHandler()}
    />
  );
}

const RangeContext = createContext<((id: string, shift: boolean) => void) | null>(null);

function SelectRow({ id }: { id: string }) {
  const press = useContext(RangeContext);
  const { rowSelection, tid } = useDataTable();
  const checked = !!rowSelection[id];
  return (
    <input
      type='checkbox'
      data-testid={tid(`select-${id}`)}
      aria-label={`Select row ${id}`}
      checked={checked}
      onChange={() => undefined}
      onClick={event => press?.(id, event.shiftKey)}
    />
  );
}

/** A head cell with its column's resize separator (arrow keys, Home, End, or a drag). */
function HeadCell<T extends RowData>({ header }: { header: Header<Features, T, unknown> }) {
  const handle = useRef<HTMLSpanElement>(null);
  const { tid } = useDataTable();
  const bound = useRef<ReturnType<typeof bindSizeHandle> | null>(null);
  const { column } = header;
  const size = column.getSize();
  useEffect(() => {
    const el = handle.current;
    if (!el) return;
    bound.current = bindSizeHandle(el, {
      value: () => column.getSize(),
      min: () => 60,
      max: () => 600,
      onChange: (width: number) =>
        header.getContext().table.setColumnSizing(sizes => ({ ...sizes, [column.id]: width })),
    });
    return () => bound.current?.disconnect();
  }, [column, header]);
  // The size changed: `aria-valuenow` follows.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `size` is the trigger
  useEffect(() => {
    bound.current?.update();
  }, [size]);
  const label = typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id;
  return (
    <th className={cn(tableHeadCellRecipe(), 'relative')} style={{ width: size }}>
      {flexRender(column.columnDef.header, header.getContext())}
      {column.getCanResize() && (
        <span
          ref={handle}
          aria-label={`Resize ${label}`}
          data-testid={tid(`resize-${column.id}`)}
          className='absolute inset-y-0 right-0 w-4 cursor-col-resize touch-none bg-border-primary-light outline-none hover:bg-border-strong-primary focus-visible:bg-border-strong-brand'
        />
      )}
    </th>
  );
}

export function DataTable<T extends RowData>({
  rows,
  columns,
  getRowId,
  onLoadPrevious,
  status,
  initialRow = 0,
  'aria-label': label,
  'data-testid': testId,
  children,
}: DataTableProps<T>) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const table = useTable<Features, T>({
    features,
    data: rows,
    columns,
    getRowId,
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
    columnResizeMode: 'onChange',
    enableRowSelection: true,
  });
  const [tbody, setTbody] = useState<HTMLTableSectionElement | null>(null);
  const host = useRef<HTMLTableElement>(null);
  const tid = (slot: string) => (testId ? `${testId}--${slot}` : undefined);
  const model = table.getRowModel().rows;
  // The gate and the selection model read the committed props, written after each commit.
  const [live] = useState(() => {
    let latest = { model, rowSelection, onLoadPrevious, status };
    return {
      commit: (next: typeof latest) => {
        latest = next;
      },
      // A previous page, asked once per first row while the page is near its top.
      gate: createLoadMore({
        count: () => latest.model.length,
        status: () => latest.status,
        onLoadMore: () => latest.onLoadPrevious,
        last: () => latest.model[0]?.id,
        edge: 'start',
      }),
      // Shift ranges take the pressed row's new state (DS Table's rule).
      keys: createKeySelection<'item-press'>({
        keys: () => Object.keys(latest.rowSelection).filter(id => latest.rowSelection[id]),
        order: () => latest.model.map(row => row.id),
        selectable: () => true,
        set: next => {
          setRowSelection(Object.fromEntries(next.map(id => [id, true])));
          return true;
        },
      }),
    };
  });
  useLayoutEffect(() => {
    live.commit({ model, rowSelection, onLoadPrevious, status });
  });

  const { items, size, virtualizer } = useVirtualizer({
    count: () => model.length,
    estimate: () => ROW_HEIGHT,
    key: index => model[index]?.id ?? String(index),
    overscan: 6,
    // The rows' offset in the page, read as the page above them changes.
    scrollMargin: () => {
      const el = tbody;
      return el ? el.getBoundingClientRect().top + el.ownerDocument.documentElement.scrollTop : 0;
    },
  });

  // The page scrolls the rows; the first page opens at `initialRow`.
  useLayoutEffect(() => {
    const page = document.scrollingElement as HTMLElement | null;
    const disconnect = virtualizer.connect(page);
    if (initialRow) virtualizer.scrollToIndex(initialRow, { align: 'start' });
    return disconnect;
  }, [virtualizer, initialRow]);

  useEffect(() => live.gate.bind(document), [live]);

  // Rows that went in above the first keep what's in view still.
  const first = useRef(model[0]?.id);
  useLayoutEffect(() => {
    const was = first.current;
    first.current = model[0]?.id;
    if (was !== undefined && was !== model[0]?.id && model.some(row => row.id === was)) {
      virtualizer.prepend();
    }
    virtualizer.refresh();
  }, [model, virtualizer]);

  const press = (id: string, shift: boolean) => {
    const why = { reason: 'item-press' as const };
    if (shift) live.keys.extend(id, { from: null, additive: true, toggle: true }, why);
    else live.keys.toggle(id, why);
  };

  const top = items[0]?.start ?? 0;
  const bottom = size - ((items.at(-1)?.start ?? 0) + (items.at(-1)?.size ?? 0));
  const span = table.getAllLeafColumns().length;

  return (
    <DataTableContext.Provider
      value={
        {
          table,
          rowSelection,
          clear: () => setRowSelection({}),
          host,
          tid,
        } as unknown as DataTableContextValue<RowData>
      }
    >
      <RangeContext.Provider value={press}>
        <table
          ref={host}
          aria-label={label}
          aria-rowcount={model.length + 1}
          data-testid={tid('table')}
          data-slot='data-table-grid'
          className='table-fixed border-separate border-spacing-0 text-left'
          style={{ width: table.getTotalSize() }}
        >
          <thead className='sticky top-0 z-10'>
            {table.getHeaderGroups().map(group => (
              <tr key={group.id}>
                {group.headers.map(header => (
                  <HeadCell key={header.id} header={header} />
                ))}
              </tr>
            ))}
          </thead>
          <tbody ref={setTbody}>
            {onLoadPrevious && (
              // Always in the flow, so the rows don't jump when a page lands and it says so.
              <tr data-loading-position='start' aria-live='polite' style={{ height: ROW_HEIGHT }}>
                <td colSpan={span} className={cn(tableBodyCellRecipe(), 'text-text-secondary')}>
                  {status === 'loading' ? 'Loading older rows…' : 'Scroll up for older rows'}
                </td>
              </tr>
            )}
            {top > 0 && <tr aria-hidden style={{ height: top }} />}
            {items.map(item => {
              const row = model[item.index];
              if (!row) return null;
              return (
                <tr
                  key={item.key}
                  aria-rowindex={item.index + 2}
                  data-selected={row.getIsSelected() || undefined}
                  data-testid={tid(`row-${row.id}`)}
                  className='group/row'
                  style={{ height: ROW_HEIGHT }}
                >
                  {row.getAllCells().map(cell => (
                    <td key={cell.id} className={cn(tableBodyCellRecipe(), 'truncate')}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              );
            })}
            {bottom > 0 && <tr aria-hidden style={{ height: bottom }} />}
          </tbody>
        </table>
        {Object.keys(rowSelection).length > 0 && children}
      </RangeContext.Provider>
    </DataTableContext.Provider>
  );
}

/**
 * The bar of actions for the selected rows, on a virtual anchor: the bottom edge of the table's
 * part in view, so it stays at the screen's bottom while the table runs past it, inside the
 * table's sides. Escape clears the selection through the layer stack.
 */
export function DataTableActionBar({ className, children, ...props }: ComponentProps<'div'>) {
  const { rowSelection, clear, host: table, tid } = useDataTable();
  const bar = useRef<HTMLDivElement>(null);
  const count = Object.keys(rowSelection).length;
  useLayoutEffect(() => {
    const el = bar.current;
    const host = table.current;
    if (!el || !host) return;
    const anchor: VirtualReference = {
      contextElement: host,
      getBoundingClientRect() {
        const box = host.getBoundingClientRect();
        const left = Math.max(box.left, 0);
        const right = Math.min(box.right, window.innerWidth);
        const y = Math.min(box.bottom, window.innerHeight) - 16;
        return { x: left, y, left, right, top: y, bottom: y, width: right - left, height: 0 };
      },
    };
    const stop = autoPosition(anchor, el, { placement: 'top', strategy: 'fixed', gutter: 0 });
    const layer = pushLayer({
      preset: 'popover',
      owner: 'data-table-action-bar',
      element: el,
      dismissOnOutsidePress: () => false,
      dismissOnFocusOutside: () => false,
      onDismiss: reason => {
        if (reason === 'escape-key') clear();
      },
    });
    return () => {
      layer.remove();
      stop();
    };
  }, [clear, table]);
  return (
    <Portal>
      <div
        ref={bar}
        role='toolbar'
        aria-label='Bulk actions'
        data-testid={tid('action-bar')}
        {...props}
        className={cn(
          'flex items-center gap-16 rounded-16 bg-component-toast-bg py-8 pr-8 pl-12 text-sm text-text-primary-alt shadow-lg',
          className,
        )}
      >
        <span>{count} selected</span>
        {children}
      </div>
    </Portal>
  );
}
