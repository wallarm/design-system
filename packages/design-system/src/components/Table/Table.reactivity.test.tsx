import type { FC, ReactNode } from 'react';
import { createContext, useContext, useEffect, useState } from 'react';

import { describe, expect, it, onTestFinished } from '@rstest/core';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import { createTableColumnHelper } from './lib';
import { Table } from './Table';
import { TableActionBar } from './TableActionBar';
import { TableColumnMenu } from './TableColumnMenu';
import { TableSettingsMenu } from './TableSettingsMenu';
import { TableSortTrigger } from './TableSortTrigger';
import type {
  TableColumnPinningState,
  TableColumnSizingState,
  TableRow,
  TableRowSelectionState,
  TableSortingState,
  TableVisibilityState,
} from './types';

// The Table tree is compiled by the React Compiler. TanStack Table v9 keeps
// row / column / header / cell objects at a stable identity while their getter
// results change, so every test here drives the same interaction more than
// once (and back) — a compiled component that memoized a getter result against
// the stable object would render the first state forever.

interface Row {
  id: string;
  name: string;
  score: number;
  status: string;
}

const data: Row[] = [
  { id: '1', name: 'Bravo', score: 20, status: 'active' },
  { id: '2', name: 'Alpha', score: 30, status: 'inactive' },
  { id: '3', name: 'Charlie', score: 10, status: 'active' },
];

const columnHelper = createTableColumnHelper<Row>();
const noop = () => undefined;

const columns = [
  columnHelper.accessor('name', { header: 'Name' }),
  columnHelper.accessor('score', { header: 'Score' }),
  columnHelper.accessor('status', { header: 'Status' }),
];

const getRows = () => screen.getAllByTestId('tbl--container--row');
const getRowNames = () => getRows().map(row => within(row).getAllByRole('cell')[0]?.textContent);
const getHeader = (name: string) => screen.getByRole('columnheader', { name: new RegExp(name) });

describe('Table reactivity under the React Compiler', () => {
  it('reflects every sort toggle in the header and the row order', async () => {
    const user = userEvent.setup();
    const Harness: FC = () => {
      const [sorting, setSorting] = useState<TableSortingState>([]);
      return (
        <Table
          data={data}
          columns={columns}
          getRowId={row => row.id}
          sorting={sorting}
          onSortingChange={setSorting}
          data-testid='tbl'
        />
      );
    };
    render(<Harness />);

    const header = getHeader('Name');
    const sortButton = () => within(header).getByTestId('tbl--container--sort');

    expect(sortButton()).toHaveAttribute('aria-label', 'Sort column');
    expect(header).not.toHaveAttribute('aria-sort');
    expect(getRowNames()).toEqual(['Bravo', 'Alpha', 'Charlie']);

    await user.click(sortButton());
    expect(sortButton()).toHaveAttribute('aria-label', 'Sorted ascending');
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    expect(getRowNames()).toEqual(['Alpha', 'Bravo', 'Charlie']);

    await user.click(sortButton());
    expect(sortButton()).toHaveAttribute('aria-label', 'Sorted descending');
    expect(header).toHaveAttribute('aria-sort', 'descending');
    expect(getRowNames()).toEqual(['Charlie', 'Bravo', 'Alpha']);

    await user.click(sortButton());
    expect(sortButton()).toHaveAttribute('aria-label', 'Sort column');
    expect(header).not.toHaveAttribute('aria-sort');
    expect(getRowNames()).toEqual(['Bravo', 'Alpha', 'Charlie']);
  });

  it('re-runs consumer header and cell renderers on state changes', async () => {
    const user = userEvent.setup();
    const reactiveColumns = [
      columnHelper.accessor('name', {
        header: ({ column }) => (
          <span data-testid='name-sort-state'>{`${column.getIsSorted()}`}</span>
        ),
        cell: ({ row }) => (
          <span data-testid={`selected-${row.id}`}>{row.getIsSelected() ? 'yes' : 'no'}</span>
        ),
      }),
      columnHelper.accessor('score', { header: 'Score' }),
    ];
    const Harness: FC = () => {
      const [sorting, setSorting] = useState<TableSortingState>([]);
      const [rowSelection, setRowSelection] = useState<TableRowSelectionState>({});
      return (
        <Table
          data={data}
          columns={reactiveColumns}
          getRowId={row => row.id}
          sorting={sorting}
          onSortingChange={setSorting}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          data-testid='tbl'
        />
      );
    };
    render(<Harness />);

    const sortButton = () =>
      within(screen.getByTestId('name-sort-state').closest('th') as HTMLElement).getByTestId(
        'tbl--container--sort',
      );

    expect(screen.getByTestId('name-sort-state')).toHaveTextContent('false');
    await user.click(sortButton());
    expect(screen.getByTestId('name-sort-state')).toHaveTextContent('asc');
    await user.click(sortButton());
    expect(screen.getByTestId('name-sort-state')).toHaveTextContent('desc');

    const firstRowCheckbox = within(getRows()[0] as HTMLElement).getByRole('checkbox');
    const firstRowId = getRows()[0]?.getAttribute('data-row-id');
    expect(screen.getByTestId(`selected-${firstRowId}`)).toHaveTextContent('no');
    await user.click(firstRowCheckbox);
    expect(screen.getByTestId(`selected-${firstRowId}`)).toHaveTextContent('yes');
    await user.click(firstRowCheckbox);
    expect(screen.getByTestId(`selected-${firstRowId}`)).toHaveTextContent('no');
  });

  it('selects all rows from the header and deselects them again, with the action bar following', async () => {
    const user = userEvent.setup();
    const Harness: FC = () => {
      const [rowSelection, setRowSelection] = useState<TableRowSelectionState>({});
      return (
        <Table
          data={data}
          columns={columns}
          getRowId={row => row.id}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          data-testid='tbl'
        >
          <TableActionBar>
            <button type='button'>Delete</button>
          </TableActionBar>
        </Table>
      );
    };
    render(<Harness />);

    const headerCheckbox = () =>
      within(screen.getByTestId('tbl--container--head')).getByRole('checkbox') as HTMLInputElement;
    const selectedRows = () => getRows().filter(row => row.hasAttribute('data-selected'));
    const actionBar = () => screen.getByTestId('tbl--container--action-bar');

    expect(actionBar()).toHaveAttribute('data-state', 'closed');

    for (let round = 0; round < 2; round++) {
      await user.click(headerCheckbox());
      expect(headerCheckbox().checked).toBe(true);
      expect(headerCheckbox().indeterminate).toBe(false);
      expect(selectedRows()).toHaveLength(data.length);
      for (const row of getRows()) expect(row).toHaveAttribute('aria-selected', 'true');
      expect(actionBar()).toHaveAttribute('data-state', 'open');
      expect(within(actionBar()).getByText(`${data.length} selected`)).toBeInTheDocument();

      await user.click(headerCheckbox());
      expect(headerCheckbox().checked).toBe(false);
      expect(headerCheckbox().indeterminate).toBe(false);
      expect(selectedRows()).toHaveLength(0);
      expect(actionBar()).toHaveAttribute('data-state', 'closed');
    }

    // Partial selection: header goes indeterminate, the bar counts one row.
    await user.click(within(getRows()[1] as HTMLElement).getByRole('checkbox'));
    expect(headerCheckbox().indeterminate).toBe(true);
    expect(selectedRows()).toHaveLength(1);
    expect(actionBar()).toHaveAttribute('data-state', 'open');
    expect(within(actionBar()).getByText('1 selected')).toBeInTheDocument();
  });

  it('moves the last-row border between the row and its expanded content on expand and collapse', async () => {
    const user = userEvent.setup();
    render(
      <Table
        data={data}
        columns={columns}
        getRowId={row => row.id}
        renderExpandedRow={row => <div>Details {row.original.name}</div>}
        data-testid='tbl'
      />,
    );

    const lastRow = () => getRows()[getRows().length - 1] as HTMLElement;
    const lastRowDataCells = () =>
      within(lastRow())
        .getAllByRole('cell')
        .filter(cell => !cell.querySelector('button'));

    for (let round = 0; round < 2; round++) {
      for (const cell of lastRowDataCells()) expect(cell.className).toMatch(/\bborder-b-0\b/);
      expect(screen.queryByTestId('tbl--container--row-expanded')).not.toBeInTheDocument();

      await user.click(within(lastRow()).getByRole('button', { name: 'Expand row' }));
      const expanded = screen.getByTestId('tbl--container--row-expanded');
      expect(within(expanded).getByText('Details Charlie').closest('td')?.className).toMatch(
        /\bborder-b-0\b/,
      );
      for (const cell of lastRowDataCells()) expect(cell.className).not.toMatch(/\bborder-b-0\b/);
      expect(within(lastRow()).getByRole('button', { name: 'Collapse row' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );

      await user.click(within(lastRow()).getByRole('button', { name: 'Collapse row' }));
    }
  });

  it('updates header and body cell widths on every column sizing change', async () => {
    const user = userEvent.setup();
    const Harness: FC = () => {
      const [columnSizing, setColumnSizing] = useState<TableColumnSizingState>({});
      return (
        <>
          <button type='button' onClick={() => setColumnSizing({ name: 250 })}>
            size-250
          </button>
          <button type='button' onClick={() => setColumnSizing({ name: 300 })}>
            size-300
          </button>
          <Table
            data={data}
            columns={columns}
            getRowId={row => row.id}
            columnSizing={columnSizing}
            onColumnSizingChange={setColumnSizing}
            data-testid='tbl'
          />
        </>
      );
    };
    render(<Harness />);

    const header = getHeader('Name');
    const nameBodyCells = () =>
      getRows().map(row => within(row).getAllByRole('cell')[0] as HTMLElement);
    const expectWidth = (width: string) => {
      expect(header.style.width).toBe(width);
      for (const cell of nameBodyCells()) expect(cell.style.width).toBe(width);
    };
    const initialWidth = header.style.width;

    await user.click(screen.getByRole('button', { name: 'size-250' }));
    expectWidth('250px');
    await user.click(screen.getByRole('button', { name: 'size-300' }));
    expectWidth('300px');
    await user.click(screen.getByRole('button', { name: 'size-250' }));
    expectWidth('250px');
    expect(initialWidth).not.toBe('250px');

    // The resize handle tracks the drag state on and off.
    const handle = within(header).getByTestId('tbl--container--resize');
    for (let round = 0; round < 2; round++) {
      expect(handle).not.toHaveAttribute('data-resizing');
      fireEvent.mouseDown(handle, { clientX: 100 });
      fireEvent.mouseMove(document, { clientX: 140 });
      expect(handle).toHaveAttribute('data-resizing');
      fireEvent.mouseUp(document, { clientX: 140 });
    }
    expect(handle).not.toHaveAttribute('data-resizing');
  });

  it('resizes a column by keyboard, preserving its bounds and reactive width announcement', async () => {
    const user = userEvent.setup();
    const sizingColumns = [
      columnHelper.accessor('name', { header: 'Name', size: 180, minSize: 120, maxSize: 240 }),
      columnHelper.accessor('score', { header: 'Score' }),
    ];
    const Harness = () => {
      const [columnSizing, setColumnSizing] = useState<TableColumnSizingState>({});
      return (
        <Table
          data={data}
          columns={sizingColumns}
          columnSizing={columnSizing}
          onColumnSizingChange={setColumnSizing}
          data-testid='tbl'
        />
      );
    };
    render(<Harness />);
    const header = getHeader('Name');
    const handle = within(header).getByRole('separator', { name: 'Resize Name column' });
    handle.focus();
    await user.keyboard('{ArrowRight}');
    expect(header).toHaveStyle({ width: '190px' });
    expect(handle).toHaveAttribute('aria-valuenow', '190');
    await user.keyboard('{ArrowLeft}');
    expect(header).toHaveStyle({ width: '180px' });
    await user.keyboard('{Home}{ArrowLeft}');
    expect(header).toHaveStyle({ width: '120px' });
    await user.keyboard('{End}{ArrowRight}');
    expect(header).toHaveStyle({ width: '240px' });
  });

  it('pins and unpins a column from its header menu', async () => {
    const user = userEvent.setup();
    const Harness: FC = () => {
      const [columnPinning, setColumnPinning] = useState<TableColumnPinningState>({});
      return (
        <Table
          data={data}
          columns={columns}
          getRowId={row => row.id}
          columnPinning={columnPinning}
          onColumnPinningChange={setColumnPinning}
          data-testid='tbl'
        />
      );
    };
    render(<Harness />);

    // Pinning hoists the column to the start, so locate body cells by the header's index.
    const statusCells = () => {
      const header = getHeader('Status');
      const index = Array.from(header.parentElement?.children ?? []).indexOf(header);
      return [
        header,
        ...getRows().map(row => within(row).getAllByRole('cell')[index] as HTMLElement),
      ];
    };
    const openMenu = async () =>
      user.click(within(getHeader('Status')).getByTestId('tbl--container--column-menu'));

    for (let round = 0; round < 2; round++) {
      for (const cell of statusCells()) expect(cell.style.position).toBe('');

      await openMenu();
      await user.click(await screen.findByRole('menuitem', { name: 'Pin' }));
      for (const cell of statusCells()) {
        expect(cell.style.position).toBe('sticky');
        expect(cell.style.left).toMatch(/^\d+(\.\d+)?px$/);
      }

      await openMenu();
      await user.click(await screen.findByRole('menuitem', { name: 'Unpin' }));
    }
  });

  it('hides and shows a column from the settings menu, keeping the switch in sync', async () => {
    const user = userEvent.setup();
    const Harness: FC = () => {
      const [columnVisibility, setColumnVisibility] = useState<TableVisibilityState>({});
      return (
        <Table
          data={data}
          columns={columns}
          getRowId={row => row.id}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          data-testid='tbl'
        >
          <TableSettingsMenu />
        </Table>
      );
    };
    render(<Harness />);

    await user.click(screen.getByRole('button', { name: 'Table settings' }));
    const statusSwitch = () =>
      within(screen.getByTestId('tbl--container--settings-menu-item-status')).getByRole(
        'checkbox',
      ) as HTMLInputElement;

    for (let round = 0; round < 2; round++) {
      expect(statusSwitch().checked).toBe(true);
      expect(screen.getAllByRole('columnheader', { name: /Status/ })).toHaveLength(1);

      await user.click(statusSwitch());
      expect(statusSwitch().checked).toBe(false);
      expect(screen.queryByRole('columnheader', { name: /Status/ })).not.toBeInTheDocument();
      for (const row of getRows()) expect(within(row).getAllByRole('cell')).toHaveLength(2);

      await user.click(statusSwitch());
    }
  });
});

// Consumer callbacks (column `cell`, a function `header`, `meta.renderMenuAction`,
// `renderExpandedRow`, `renderGroupRow`) render as elements of their own
// (lib/ConsumerRender): they may call hooks and read context, and their element
// is recreated on every table state change so the getters they read stay fresh.
// A memoized call would skip the consumer's hooks ("Rendered fewer hooks than
// expected") or keep stale context and getter values.
describe('Consumer callbacks under the React Compiler', () => {
  const Label = createContext('first');

  const LabelHarness: FC<{ children: (toggle: () => void) => ReactNode }> = ({ children }) => {
    const [label, setLabel] = useState('first');
    const toggle = () => setLabel(prev => (prev === 'first' ? 'second' : 'first'));
    return <Label.Provider value={label}>{children(toggle)}</Label.Provider>;
  };

  const toggleButton = (toggle: () => void) => (
    <button type='button' data-testid='toggle-label' onClick={toggle}>
      toggle
    </button>
  );

  it('keeps a function header with hooks working across non-state re-renders', async () => {
    const user = userEvent.setup();
    const hookColumns = [
      columnHelper.accessor('name', {
        header: () => {
          // oxlint-disable-next-line react-hooks/rules-of-hooks -- TanStack renders this anonymous consumer callback as a component; keep its compiler regression coverage.
          const [text] = useState('Hooked name');
          return <span data-testid='hook-header'>{text}</span>;
        },
      }),
      columnHelper.accessor('score', { header: 'Score' }),
    ];
    const Harness: FC = () => {
      const [isLoading, setIsLoading] = useState(false);
      return (
        <>
          <button type='button' data-testid='toggle-loading' onClick={() => setIsLoading(v => !v)}>
            loading
          </button>
          <Table
            data={data}
            columns={hookColumns}
            getRowId={row => row.id}
            isLoading={isLoading}
            data-testid='tbl'
          />
        </>
      );
    };
    render(<Harness />);

    for (let round = 0; round < 2; round++) {
      await user.click(screen.getByTestId('toggle-loading'));
      expect(screen.getByTestId('hook-header')).toHaveTextContent('Hooked name');
      await user.click(screen.getByTestId('toggle-loading'));
      expect(screen.getByTestId('hook-header')).toHaveTextContent('Hooked name');
    }
  });

  it('re-reads context in a function header', async () => {
    const user = userEvent.setup();
    const contextColumns = [
      columnHelper.accessor('name', {
        // oxlint-disable-next-line react-hooks/rules-of-hooks -- TanStack renders this anonymous consumer callback as a component; keep its compiler regression coverage.
        header: () => <span data-testid='ctx-header'>{useContext(Label)}</span>,
      }),
    ];
    render(
      <LabelHarness>
        {toggle => (
          <>
            {toggleButton(toggle)}
            <Table
              data={data}
              columns={contextColumns}
              getRowId={row => row.id}
              data-testid='tbl'
            />
          </>
        )}
      </LabelHarness>,
    );

    expect(screen.getByTestId('ctx-header')).toHaveTextContent('first');
    await user.click(screen.getByTestId('toggle-label'));
    expect(screen.getByTestId('ctx-header')).toHaveTextContent('second');
    await user.click(screen.getByTestId('toggle-label'));
    expect(screen.getByTestId('ctx-header')).toHaveTextContent('first');
  });

  it('re-reads context in renderMenuAction', async () => {
    const user = userEvent.setup();
    const menuColumns = [
      columnHelper.accessor('name', {
        header: 'Name',
        meta: {
          resizeType: 'cut',
          renderMenuAction: row => (
            // oxlint-disable-next-line react-hooks/rules-of-hooks -- Table renders this anonymous consumer callback as a component; keep its compiler regression coverage.
            <span data-testid={`menu-action-${row.id}`}>{useContext(Label)}</span>
          ),
        },
      }),
      columnHelper.accessor('score', { header: 'Score' }),
    ];
    render(
      <LabelHarness>
        {toggle => (
          <>
            {toggleButton(toggle)}
            <Table data={data} columns={menuColumns} getRowId={row => row.id} data-testid='tbl' />
          </>
        )}
      </LabelHarness>,
    );

    expect(screen.getByTestId('menu-action-1')).toHaveTextContent('first');
    await user.click(screen.getByTestId('toggle-label'));
    expect(screen.getByTestId('menu-action-1')).toHaveTextContent('second');
    await user.click(screen.getByTestId('toggle-label'));
    expect(screen.getByTestId('menu-action-1')).toHaveTextContent('first');
  });

  it('keeps hooks and re-reads context in renderExpandedRow', async () => {
    const user = userEvent.setup();
    render(
      <LabelHarness>
        {toggle => (
          <>
            {toggleButton(toggle)}
            <Table
              data={data}
              columns={columns}
              getRowId={row => row.id}
              renderExpandedRow={row => {
                const [prefix] = useState('label:');
                return (
                  <span data-testid={`expanded-${row.id}`}>
                    {prefix} {useContext(Label)}
                  </span>
                );
              }}
              data-testid='tbl'
            />
          </>
        )}
      </LabelHarness>,
    );

    await user.click(within(getRows()[0]).getByRole('button', { name: 'Expand row' }));
    expect(screen.getByTestId('expanded-1')).toHaveTextContent('first');
    await user.click(screen.getByTestId('toggle-label'));
    expect(screen.getByTestId('expanded-1')).toHaveTextContent('second');
    await user.click(screen.getByTestId('toggle-label'));
    expect(screen.getByTestId('expanded-1')).toHaveTextContent('first');
  });

  it('keeps hooks, own state, context and getters fresh in every consumer callback', async () => {
    const user = userEvent.setup();
    const Counter: FC<{ id: string }> = ({ id }) => {
      const [count, setCount] = useState(0);
      return (
        <button type='button' data-testid={`count-${id}`} onClick={() => setCount(c => c + 1)}>
          {count}
        </button>
      );
    };
    const hookColumns = [
      columnHelper.accessor('name', {
        header: function Header({ column }) {
          const [count, setCount] = useState(0);
          return (
            <button type='button' data-testid='header' onClick={() => setCount(c => c + 1)}>
              {`${useContext(Label)}|${column.getIsSorted()}|${count}`}
            </button>
          );
        },
        cell: function Cell({ row, getValue }) {
          const [count, setCount] = useState(0);
          return (
            <button
              type='button'
              data-testid={`cell-${row.id}`}
              onClick={() => setCount(c => c + 1)}
            >
              {`${useContext(Label)}|${getValue()}|${row.getIsSelected()}|${count}`}
            </button>
          );
        },
        meta: {
          resizeType: 'cut',
          renderMenuAction: function MenuAction(row) {
            const [count, setCount] = useState(0);
            return (
              <button
                type='button'
                data-testid={`menu-${row.id}`}
                onClick={() => setCount(c => c + 1)}
              >
                {`${useContext(Label)}|${row.getIsSelected()}|${count}`}
              </button>
            );
          },
        },
      }),
      columnHelper.accessor('score', {
        header: ({ column }) => <span data-testid='score-size'>{column.getSize()}</span>,
      }),
    ];
    const renderExpandedRow = function ExpandedRow(row: TableRow<Row>) {
      const [count, setCount] = useState(0);
      return (
        <button
          type='button'
          data-testid={`expanded-${row.id}`}
          onClick={() => setCount(c => c + 1)}
        >
          {`${useContext(Label)}|${row.getIsSelected()}|${count}`}
        </button>
      );
    };
    const api: {
      sort?: (s: TableSortingState) => void;
      select?: (s: TableRowSelectionState) => void;
      size?: (s: TableColumnSizingState) => void;
      rename?: () => void;
    } = {};
    const Harness: FC = () => {
      const [rows, setRows] = useState(data);
      const [sorting, setSorting] = useState<TableSortingState>([]);
      const [rowSelection, setRowSelection] = useState<TableRowSelectionState>({});
      const [columnSizing, setColumnSizing] = useState<TableColumnSizingState>({});
      api.sort = setSorting;
      api.select = setRowSelection;
      api.size = setColumnSizing;
      api.rename = () =>
        setRows(prev => prev.map(r => (r.id === '1' ? { ...r, name: 'Bravo!' } : r)));
      return (
        <LabelHarness>
          {toggle => (
            <>
              {toggleButton(toggle)}
              <Table
                data={rows}
                columns={hookColumns}
                getRowId={row => row.id}
                sorting={sorting}
                onSortingChange={setSorting}
                rowSelection={rowSelection}
                onRowSelectionChange={setRowSelection}
                columnSizing={columnSizing}
                onColumnSizingChange={setColumnSizing}
                renderExpandedRow={renderExpandedRow}
                renderFullWidthRow={row =>
                  row.id === '3' ? (
                    <span data-testid='full-width'>
                      {`${row.getIsSelected()}`}
                      <Counter id='full-width' />
                    </span>
                  ) : undefined
                }
                data-testid='tbl'
              />
            </>
          )}
        </LabelHarness>
      );
    };
    render(<Harness />);
    const text = (id: string) => screen.getByTestId(id).textContent;

    await user.click(
      within(getRows()[0] as HTMLElement).getByRole('button', { name: 'Expand row' }),
    );
    // Each callback's own state lives in its own fiber and survives everything below.
    for (const id of ['header', 'cell-1', 'menu-1', 'expanded-1', 'count-full-width']) {
      await user.click(screen.getByTestId(id));
    }
    expect(text('header')).toBe('first|false|1');
    expect(text('cell-1')).toBe('first|Bravo|false|1');
    expect(text('menu-1')).toBe('first|false|1');
    expect(text('expanded-1')).toBe('first|false|1');
    expect(text('full-width')).toBe('false1');

    for (let round = 0; round < 2; round++) {
      act(() => api.sort?.([{ id: 'name', desc: false }]));
      expect(text('header')).toBe('first|asc|1');
      act(() => api.sort?.([]));
      expect(text('header')).toBe('first|false|1');

      act(() => api.select?.({ '1': true, '3': true }));
      expect(text('cell-1')).toBe('first|Bravo|true|1');
      expect(text('menu-1')).toBe('first|true|1');
      expect(text('expanded-1')).toBe('first|true|1');
      expect(text('full-width')).toBe('true1');
      act(() => api.select?.({}));
      expect(text('cell-1')).toBe('first|Bravo|false|1');
      expect(text('full-width')).toBe('false1');

      act(() => api.size?.({ score: 200 + round }));
      expect(text('score-size')).toBe(`${200 + round}`);

      await user.click(screen.getByTestId('toggle-label'));
      expect(text('header')).toBe('second|false|1');
      expect(text('cell-1')).toBe('second|Bravo|false|1');
      expect(text('menu-1')).toBe('second|false|1');
      expect(text('expanded-1')).toBe('second|false|1');
      await user.click(screen.getByTestId('toggle-label'));
      expect(text('cell-1')).toBe('first|Bravo|false|1');
    }

    act(() => api.rename?.());
    expect(text('cell-1')).toBe('first|Bravo!|false|1');

    // Collapse and expand again: the expanded content remounts with fresh state.
    await user.click(
      within(getRows()[0] as HTMLElement).getByRole('button', { name: 'Collapse row' }),
    );
    expect(screen.queryByTestId('expanded-1')).not.toBeInTheDocument();
    await user.click(
      within(getRows()[0] as HTMLElement).getByRole('button', { name: 'Expand row' }),
    );
    expect(text('expanded-1')).toBe('first|false|0');
  });

  it('keeps hooks and getters fresh in renderGroupRow', async () => {
    interface Group {
      id: string;
      name: string;
      score: number;
      status: string;
      subRows?: Group[];
    }
    const groups: Group[] = [
      {
        id: 'g',
        name: 'Group',
        score: 0,
        status: '',
        subRows: [data[0] as Group, data[1] as Group],
      },
    ];
    const groupColumns = createTableColumnHelper<Group>();
    const renderGroupRow = function GroupRow(row: TableRow<Group>) {
      const [label] = useState('group');
      return <span data-testid='group-row'>{`${label}|${row.getIsSelected()}`}</span>;
    };
    // Stable options: new ones would rebuild the row model and hand the row a
    // new object, re-rendering the callback for a reason other than `rev`.
    const groupCols = [groupColumns.accessor('name', { header: 'Name' })];
    const getRowId = (row: Group) => row.id;
    const getSubRows = (row: Group) => row.subRows;
    const api: { select?: (s: TableRowSelectionState) => void } = {};
    const Harness: FC = () => {
      const [rowSelection, setRowSelection] = useState<TableRowSelectionState>({});
      api.select = setRowSelection;
      return (
        <Table
          data={groups}
          columns={groupCols}
          getRowId={getRowId}
          getSubRows={getSubRows}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          groupRowSpan='full'
          renderGroupRow={renderGroupRow}
          data-testid='tbl'
        />
      );
    };
    render(<Harness />);
    await screen.findByTestId('group-row');

    for (let round = 0; round < 2; round++) {
      expect(screen.getByTestId('group-row')).toHaveTextContent('group|false');
      await act(async () => api.select?.({ g: true }));
      expect(screen.getByTestId('group-row')).toHaveTextContent('group|true');
      await act(async () => api.select?.({}));
    }
  });

  it('replaces the default sort trigger and column menu in the first render', () => {
    const customColumns = [
      columnHelper.accessor('name', { header: 'Name' }),
      columnHelper.accessor('status', { header: 'Status' }),
      columnHelper.accessor('score', {
        header: ({ column }) => (
          <>
            <TableSortTrigger column={column} data-testid='custom-sort'>
              Score
            </TableSortTrigger>
            <TableColumnMenu column={column} aria-label='Custom menu' />
          </>
        ),
      }),
    ];
    // Render the way a browser commits a mount — outside act(), which would
    // also flush passive effects and any update they schedule. flushSync
    // returns after the commit and the synchronous re-render a layout effect
    // schedules, i.e. before the browser could paint. Registration in a
    // passive effect would still show the defaults here.
    const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    const actEnvironment = env.IS_REACT_ACT_ENVIRONMENT;
    env.IS_REACT_ACT_ENVIRONMENT = false;
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    onTestFinished(() => {
      flushSync(() => root.unmount());
      container.remove();
      env.IS_REACT_ACT_ENVIRONMENT = actEnvironment;
    });
    flushSync(() =>
      root.render(
        <Table
          data={data}
          columns={customColumns}
          getRowId={row => row.id}
          sorting={[]}
          onSortingChange={noop}
          columnPinning={{}}
          onColumnPinningChange={noop}
          data-testid='tbl'
        />,
      ),
    );

    const scoreHeader = getHeader('Score');
    const sortButtons = within(scoreHeader).getAllByRole('button', { name: /^Sort/ });
    expect(sortButtons).toEqual([screen.getByTestId('custom-sort')]);
    expect(within(scoreHeader).getAllByRole('button', { name: /More|Custom menu/ })).toEqual([
      within(scoreHeader).getByRole('button', { name: 'Custom menu' }),
    ]);
    // A column without a custom header keeps both defaults.
    expect(within(getHeader('Status')).getAllByRole('button', { name: /^Sort/ })).toHaveLength(1);
    expect(within(getHeader('Status')).getAllByRole('button', { name: 'More' })).toHaveLength(1);
  });

  it('never renders the default sort trigger or column menu next to custom ones', () => {
    const customColumns = [
      columnHelper.accessor('name', { header: 'Name', enableSorting: false }),
      columnHelper.accessor('score', {
        header: ({ column }) => (
          <>
            <TableSortTrigger column={column} data-testid='custom-sort'>
              Score
            </TableSortTrigger>
            <TableColumnMenu column={column} aria-label='Custom menu' />
          </>
        ),
      }),
    ];
    // Every node the mount inserts or removes: a default rendered in the first
    // commit and dropped before paint shows up among the removed nodes.
    const observer = new MutationObserver(noop);
    observer.observe(document.body, { childList: true, subtree: true });
    render(
      <Table
        data={data}
        columns={customColumns}
        getRowId={row => row.id}
        sorting={[]}
        onSortingChange={noop}
        columnPinning={{}}
        onColumnPinningChange={noop}
        data-testid='tbl'
      />,
    );
    const touched = observer
      .takeRecords()
      .flatMap(record => [...record.addedNodes, ...record.removedNodes])
      .filter((node): node is Element => node instanceof Element)
      .flatMap(element => [element, ...element.querySelectorAll('*')]);
    observer.disconnect();

    expect(screen.getByTestId('custom-sort')).toBeInTheDocument();
    expect(touched.filter(el => el.getAttribute('data-testid') === 'tbl--container--sort')).toEqual(
      [],
    );
    expect(touched.filter(el => el.getAttribute('aria-label') === 'More')).toEqual([]);
  });

  it('mounts a function header once, with or without custom parts', () => {
    const log: string[] = [];
    const Logged: FC<{ name: string; children: ReactNode }> = ({ name, children }) => {
      useState(() => log.push(`${name}:init`));
      useEffect(() => {
        log.push(`${name}:mount`);
        return () => {
          log.push(`${name}:unmount`);
        };
      }, [name]);
      return children;
    };
    const loggedColumns = [
      columnHelper.accessor('name', {
        header: () => <Logged name='plain'>Name</Logged>,
      }),
      columnHelper.accessor('score', {
        header: ({ column }) => (
          <Logged name='custom'>
            <TableSortTrigger column={column}>Score</TableSortTrigger>
          </Logged>
        ),
      }),
      columnHelper.accessor('status', {
        header: () => <Logged name='tooltip'>Status</Logged>,
        meta: { description: { type: 'tooltip', content: 'Hint' } },
      }),
    ];
    render(
      <Table
        data={data}
        columns={loggedColumns}
        getRowId={row => row.id}
        sorting={[]}
        onSortingChange={noop}
        data-testid='tbl'
      />,
    );

    expect([...log].sort()).toEqual(
      [
        'custom:init',
        'custom:mount',
        'plain:init',
        'plain:mount',
        'tooltip:init',
        'tooltip:mount',
      ].sort(),
    );
  });

  it('keeps header state that shows and hides a custom column menu', async () => {
    const user = userEvent.setup();
    const toggleColumns = [
      columnHelper.accessor('name', { header: 'Name' }),
      columnHelper.accessor('score', {
        header: function Header({ column }) {
          const [on, setOn] = useState(false);
          return (
            <>
              <button type='button' data-testid='toggle-menu' onClick={() => setOn(v => !v)}>
                {on ? 'ON' : 'OFF'}
              </button>
              {on && <TableColumnMenu column={column} aria-label='Custom menu' />}
            </>
          );
        },
      }),
    ];
    render(
      <Table
        data={data}
        columns={toggleColumns}
        getRowId={row => row.id}
        columnPinning={{}}
        onColumnPinningChange={noop}
        data-testid='tbl'
      />,
    );
    const scoreHeader = screen.getAllByRole('columnheader')[1] as HTMLElement;
    expect(within(scoreHeader).getAllByRole('button', { name: 'More' })).toHaveLength(1);

    for (let round = 0; round < 2; round++) {
      await user.click(screen.getByTestId('toggle-menu'));
      expect(screen.getByTestId('toggle-menu')).toHaveTextContent('ON');
      expect(within(scoreHeader).getByRole('button', { name: 'Custom menu' })).toBeInTheDocument();
      expect(within(scoreHeader).queryByRole('button', { name: 'More' })).not.toBeInTheDocument();

      await user.click(screen.getByTestId('toggle-menu'));
      expect(screen.getByTestId('toggle-menu')).toHaveTextContent('OFF');
      expect(within(scoreHeader).getAllByRole('button', { name: 'More' })).toHaveLength(1);
    }
  });

  it('brings the default sort trigger back when the custom one goes away', async () => {
    const user = userEvent.setup();
    const Custom = createContext(true);
    const customColumns = [
      columnHelper.accessor('name', {
        header: function Header({ column }) {
          return useContext(Custom) ? (
            <TableSortTrigger column={column} data-testid='custom-sort'>
              Name
            </TableSortTrigger>
          ) : (
            'Name'
          );
        },
      }),
    ];
    const Harness: FC = () => {
      const [custom, setCustom] = useState(true);
      return (
        <Custom.Provider value={custom}>
          <button type='button' data-testid='toggle-custom' onClick={() => setCustom(v => !v)}>
            toggle
          </button>
          <Table
            data={data}
            columns={customColumns}
            getRowId={row => row.id}
            sorting={[]}
            onSortingChange={noop}
            data-testid='tbl'
          />
        </Custom.Provider>
      );
    };
    render(<Harness />);

    expect(within(getHeader('Name')).getAllByRole('button', { name: /^Sort/ })).toEqual([
      screen.getByTestId('custom-sort'),
    ]);
    await user.click(screen.getByTestId('toggle-custom'));
    expect(screen.queryByTestId('custom-sort')).not.toBeInTheDocument();
    expect(within(getHeader('Name')).getAllByRole('button', { name: /^Sort/ })).toHaveLength(1);
  });
});
