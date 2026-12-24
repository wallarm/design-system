import { type FC, type ReactNode, createRef, useState } from 'react';

import { afterEach, onTestFinished, describe, expect, it, rs } from '@rstest/core';
import { render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import {
  ActionBarClear,
  ActionBarCount,
  ActionBarSelectAll,
  ActionBarSeparator,
} from '../ActionBar';
import { AgentItem, AvatarContent, AvatarName } from '../Avatar';
import { Button } from '../Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { createTableColumnHelper } from './lib';
import { Table } from './Table';
import { TableActionBar, TableActionBarSelection } from './TableActionBar';
import {
  TableColumnMenu,
  TableColumnMenuHideItem,
  TableColumnMenuMoveLeftItem,
  TableColumnMenuMoveRightItem,
  TableColumnMenuPinItem,
  TableColumnMenuSortItem,
} from './TableColumnMenu';
import { TableEmptyState } from './TableEmptyState';
import {
  TableScrollHandler,
  TableScrollHandlerLeft,
  TableScrollHandlerRight,
} from './TableScrollHandler';
import {
  TableSettingsMenu,
  TableSettingsMenuItem,
  TableSettingsMenuReset,
  TableSettingsMenuSearch,
} from './TableSettingsMenu';
import { TableSortTrigger } from './TableSortTrigger';
import type { TableRowSelectionState, TableSortingState } from './types';

// Table is a compound API; the canonical analytics seams are:
//   1. Consumer-rendered cell content via `column.cell(ctx)` render-prop
//   2. Consumer-rendered per-row actions via `column.meta.renderMenuAction(row)`
//   3. Consumer-rendered TableActionBar items
//   4. Wrapper `data-testid` lands on the internal scroll/container root
//   5. `TableSortTrigger` rendered by the column's `header` —
//      suppresses the DS auto-rendered sort icon and exposes the real
//      `<button>` as a per-column analytics target.
//   6. `TableColumnMenu` (+ TableColumnMenuMoveLeftItem / MoveRightItem /
//      SortItem / PinItem / HideItem) rendered by `header(ctx)` —
//      suppresses the DS auto-rendered "…" menu and exposes both the trigger
//      `<button>` and every per-item `[role="menuitem"]` as analytics targets.
//   7. Resize / DnD reorder / column sizing remain DS-owned internal controls
//      and stay a documented gap — derive analytics from TanStack's
//      `onColumnSizingChange` / `onColumnOrderChange` callbacks at the
//      consumer's call site. See docs/metrics/contract.md.

interface Row {
  id: string;
  name: string;
  status: string;
}

const data: Row[] = [
  { id: '1', name: 'Alpha', status: 'active' },
  { id: '2', name: 'Bravo', status: 'inactive' },
];

const columnHelper = createTableColumnHelper<Row>();

const baseColumns = [
  columnHelper.accessor('name', {
    header: 'Name',
    enableSorting: true,
    cell: ctx => (
      <a
        href={`/r/${ctx.row.original.id}`}
        data-testid={`cell-name-${ctx.row.original.id}`}
        data-analytics-id='ROW_OPEN'
        data-analytics-props={`{"id":"${ctx.row.original.id}"}`}
      >
        {ctx.getValue<string>()}
      </a>
    ),
  }),
  columnHelper.accessor('status', {
    header: 'Status',
    enableSorting: false,
    // `renderMenuAction` only renders inside the master / cut column, so we
    // mark this column accordingly to exercise the seam in tests.
    meta: {
      resizeType: 'cut',
      renderMenuAction: row => (
        <Button
          data-testid={`row-menu-${row.id}`}
          data-analytics-id='ROW_MENU'
          variant='ghost'
          size='small'
        >
          ⋯
        </Button>
      ),
    },
    cell: ctx => ctx.getValue<string>(),
  }),
];

describe('Attribute pass-through (compound seams)', () => {
  it('forwards data-analytics-id from a cell render-prop to the rendered cell node', () => {
    render(<Table data={data} columns={baseColumns} data-testid='table' />);

    const cell = screen.getByTestId('cell-name-1');
    expect(cell.tagName).toBe('A');
    expect(cell).toHaveAttribute('data-analytics-id', 'ROW_OPEN');
    expect(cell).toHaveAttribute('data-analytics-props', '{"id":"1"}');
  });

  it('forwards data-analytics-id from renderMenuAction to the per-row action <button>', () => {
    render(<Table data={data} columns={baseColumns} data-testid='table' />);

    const action = screen.getByTestId('row-menu-1');
    expect(action.tagName).toBe('BUTTON');
    expect(action).toHaveAttribute('data-analytics-id', 'ROW_MENU');
  });

  it('places data-testid on the Table wrapper root', () => {
    render(<Table data={data} columns={baseColumns} data-testid='table' />);
    expect(screen.getByTestId('table')).toBeInTheDocument();
  });
});

describe('Click resolution', () => {
  it('resolves clicks on a cell link to its analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(<Table data={data} columns={baseColumns} data-testid='table' />);

    await userEvent.click(screen.getByTestId('cell-name-1'));
    expect(captured).toHaveBeenCalledWith('ROW_OPEN');
  });

  it('resolves clicks on a per-row action button to its analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(<Table data={data} columns={baseColumns} data-testid='table' />);

    await userEvent.click(screen.getByTestId('row-menu-1'));
    expect(captured).toHaveBeenCalledWith('ROW_MENU');
  });
});

describe('Master cell click', () => {
  // The row menu's content is portaled to <body>, but React still bubbles its clicks up the React
  // tree to the master cell's onClick — a menu item must not also open the row's details.
  it('ignores clicks bubbling from a portaled row menu', async () => {
    const user = userEvent.setup();
    const onMasterCellClick = rs.fn();
    const onSelect = rs.fn();
    const columns = [
      columnHelper.accessor('name', {
        header: 'Name',
        meta: {
          renderMenuAction: row => (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant='ghost' size='small' data-testid={`row-menu-${row.id}`}>
                  ⋯
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem value='delete' onSelect={onSelect}>
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ),
        },
        cell: ctx => ctx.getValue<string>(),
      }),
    ];

    render(<Table data={data} columns={columns} onMasterCellClick={onMasterCellClick} />);

    await user.click(screen.getByTestId('row-menu-1'));
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));

    expect(onSelect).toHaveBeenCalled();
    expect(onMasterCellClick).not.toHaveBeenCalled();

    await user.click(screen.getByText('Alpha'));
    expect(onMasterCellClick).toHaveBeenCalledWith('0');
  });
});

describe('Sort handler: default (auto-render) — no per-button analytics seam', () => {
  it('does not expose per-column analytics-id on the auto-rendered sort <button>', () => {
    // Default behavior when the consumer does NOT supply a <TableSortTrigger>
    // in the column's `header` — DS auto-renders `TableSortHandler` and that
    // button is intentionally not a public seam. Use `<TableSortTrigger>` or
    // `onSortingChange` instead.
    render(
      <Table data={data} columns={baseColumns} onSortingChange={rs.fn()} data-testid='table' />,
    );

    const sortButton = screen.getByLabelText(/Sort column|Sorted /i);
    expect(sortButton.tagName).toBe('BUTTON');
    expect(sortButton).not.toHaveAttribute('data-analytics-id');
  });

  it('exposes a callback seam (onSortingChange) for consumer-side analytics', async () => {
    const onSortingChange = rs.fn();
    render(
      <Table<Row>
        data={data}
        columns={baseColumns}
        onSortingChange={onSortingChange}
        data-testid='table'
      />,
    );

    const sortButton = screen.getByLabelText(/Sort column|Sorted /i);
    await userEvent.click(sortButton);

    // TanStack-style updater (state or fn(state)). Either form yields the
    // column id + direction at the call site — the callback workaround for
    // consumers that don't need a per-button DOM analytics target.
    expect(onSortingChange).toHaveBeenCalled();
    const arg = onSortingChange.mock.calls[0][0];
    const next: TableSortingState =
      typeof arg === 'function' ? (arg as (s: TableSortingState) => TableSortingState)([]) : arg;
    expect(next[0]?.id).toBe('name');
  });
});

describe('TableSortTrigger: per-column compound seam', () => {
  const columnsWithCustomSort = [
    columnHelper.accessor('name', {
      header: ({ column }) => (
        <TableSortTrigger
          column={column}
          data-testid='sort-name'
          data-analytics-id='USERS_SORT_NAME'
          data-analytics-props='{"page":"users"}'
        >
          Name
        </TableSortTrigger>
      ),
      enableSorting: true,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: false,
      cell: ctx => ctx.getValue<string>(),
    }),
  ];

  it('lands data-analytics-id verbatim on the real <button>', () => {
    render(
      <Table
        data={data}
        columns={columnsWithCustomSort}
        onSortingChange={rs.fn()}
        data-testid='table'
      />,
    );

    const button = screen.getByTestId('sort-name');
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('data-analytics-id', 'USERS_SORT_NAME');
    expect(button).toHaveAttribute('data-analytics-props', '{"page":"users"}');
  });

  it('suppresses the DS auto-rendered sort button — only the consumer-rendered one exists', () => {
    render(
      <Table
        data={data}
        columns={columnsWithCustomSort}
        onSortingChange={rs.fn()}
        data-testid='table'
      />,
    );

    // Exactly one sort button for the `name` column. The default
    // TableSortHandler would have added a second; the trigger's registration
    // with its head cell prevents that.
    const sortButtons = screen.getAllByLabelText(/Sort column|Sorted /i);
    expect(sortButtons).toHaveLength(1);
    expect(sortButtons[0]).toHaveAttribute('data-analytics-id', 'USERS_SORT_NAME');
  });

  it('resolves clicks on the icon to the consumer-supplied analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <Table
        data={data}
        columns={columnsWithCustomSort}
        onSortingChange={rs.fn()}
        data-testid='table'
      />,
    );

    await userEvent.click(screen.getByTestId('sort-name'));
    expect(captured).toHaveBeenCalledWith('USERS_SORT_NAME');
  });

  it('persists the analytics-id across sort direction toggles', async () => {
    const Harness = () => {
      const [sorting, setSorting] = useState<TableSortingState>([]);
      return (
        <Table<Row>
          data={data}
          columns={columnsWithCustomSort}
          sorting={sorting}
          onSortingChange={updater =>
            setSorting(prev => (typeof updater === 'function' ? updater(prev) : updater))
          }
          data-testid='table'
        />
      );
    };

    render(<Harness />);
    await userEvent.click(screen.getByTestId('sort-name'));

    const button = screen.getByTestId('sort-name');
    expect(button).toHaveAttribute('data-analytics-id', 'USERS_SORT_NAME');
    // aria-label switched to reflect the new direction — verifies state
    // change actually happened so persistence is meaningful.
    expect(button).toHaveAttribute('aria-label', expect.stringMatching(/Sorted /i));
  });

  it('composes consumer onClick with internal toggleSorting (both fire)', async () => {
    const consumerClick = rs.fn();
    const onSortingChange = rs.fn();

    render(
      <Table<Row>
        data={data}
        columns={[
          columnHelper.accessor('name', {
            header: ({ column }) => (
              <TableSortTrigger
                column={column}
                data-testid='sort-name'
                data-analytics-id='USERS_SORT_NAME'
                onClick={consumerClick}
              >
                Name
              </TableSortTrigger>
            ),
            enableSorting: true,
          }),
        ]}
        onSortingChange={onSortingChange}
        data-testid='table'
      />,
    );

    await userEvent.click(screen.getByTestId('sort-name'));
    expect(consumerClick).toHaveBeenCalledTimes(1);
    expect(onSortingChange).toHaveBeenCalledTimes(1);
  });

  it('lets consumer onClick short-circuit toggleSorting via preventDefault', async () => {
    const onSortingChange = rs.fn();

    render(
      <Table<Row>
        data={data}
        columns={[
          columnHelper.accessor('name', {
            header: ({ column }) => (
              <TableSortTrigger
                column={column}
                data-testid='sort-name'
                data-analytics-id='USERS_SORT_NAME'
                onClick={e => e.preventDefault()}
              >
                Name
              </TableSortTrigger>
            ),
            enableSorting: true,
          }),
        ]}
        onSortingChange={onSortingChange}
        data-testid='table'
      />,
    );

    await userEvent.click(screen.getByTestId('sort-name'));
    expect(onSortingChange).not.toHaveBeenCalled();
  });

  it('does not affect columns that opt out — auto-render still works elsewhere', () => {
    // Mixed: `name` uses TableSortTrigger, `status` would be sortable but
    // opts out. Confirms the opt-out is per-column, not table-wide.
    const mixedColumns = [
      columnHelper.accessor('name', {
        header: ({ column }) => (
          <TableSortTrigger column={column} data-testid='sort-name' data-analytics-id='SORT_NAME'>
            Name
          </TableSortTrigger>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        enableSorting: true,
      }),
    ];

    render(
      <Table data={data} columns={mixedColumns} onSortingChange={rs.fn()} data-testid='table' />,
    );

    // Two sort buttons total: one from the consumer (with id), one auto-rendered (without).
    const sortButtons = screen.getAllByLabelText(/Sort column|Sorted /i);
    expect(sortButtons).toHaveLength(2);

    const withId = sortButtons.find(b => b.getAttribute('data-analytics-id') === 'SORT_NAME');
    const withoutId = sortButtons.find(b => !b.hasAttribute('data-analytics-id'));
    expect(withId).toBeDefined();
    expect(withoutId).toBeDefined();
  });
});

describe('TableColumnMenu: default auto-render (legacy behavior)', () => {
  // Master column is the first data column ('name'); column menu is rendered
  // only for non-master columns. We add a third column 'category' to exercise
  // both default auto-render and the consumer-supplied override path.
  interface MenuRow {
    id: string;
    name: string;
    status: string;
    category: string;
  }
  const menuData: MenuRow[] = [
    { id: '1', name: 'Alpha', status: 'active', category: 'A' },
    { id: '2', name: 'Bravo', status: 'inactive', category: 'B' },
  ];
  const menuColumnHelper = createTableColumnHelper<MenuRow>();

  const defaultMenuColumns = [
    menuColumnHelper.accessor('name', { header: 'Name', enableSorting: true }),
    menuColumnHelper.accessor('status', {
      header: 'Status',
      enableSorting: true,
      cell: ctx => ctx.getValue<string>(),
    }),
    menuColumnHelper.accessor('category', {
      header: 'Category',
      enableSorting: true,
      cell: ctx => ctx.getValue<string>(),
    }),
  ];

  it('renders the trigger when at least one action is available', () => {
    render(
      <Table<MenuRow>
        data={menuData}
        columns={defaultMenuColumns}
        onSortingChange={rs.fn()}
        onColumnPinningChange={rs.fn()}
        onColumnVisibilityChange={rs.fn()}
        data-testid='table'
      />,
    );

    // Master column ('name') is excluded; remaining sortable+pin+hide cols
    // each get their own trigger.
    const triggers = screen.getAllByRole('button', { name: 'More' });
    expect(triggers).toHaveLength(2);
    triggers.forEach(trigger => {
      expect(trigger).not.toHaveAttribute('data-analytics-id');
    });
  });

  it('exposes onColumnVisibilityChange when the default Hide item is selected', async () => {
    const onColumnVisibilityChange = rs.fn();
    render(
      <Table<MenuRow>
        data={menuData}
        columns={defaultMenuColumns}
        onColumnVisibilityChange={onColumnVisibilityChange}
        data-testid='table'
      />,
    );

    const trigger = screen.getAllByRole('button', { name: 'More' })[0]!;
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByText('Hide'));

    expect(onColumnVisibilityChange).toHaveBeenCalled();
  });
});

describe('TableColumnMenu: per-item compound seam (consumer-supplied children)', () => {
  interface MenuRow {
    id: string;
    name: string;
    status: string;
  }
  const menuData: MenuRow[] = [
    { id: '1', name: 'Alpha', status: 'active' },
    { id: '2', name: 'Bravo', status: 'inactive' },
  ];
  const menuColumnHelper = createTableColumnHelper<MenuRow>();

  const renderColumnsWithMenu = (props: { withSortItems?: boolean } = {}) => [
    menuColumnHelper.accessor('name', { header: 'Name', enableSorting: true }),
    menuColumnHelper.accessor('status', {
      header: ({ column }) => (
        <>
          Status
          <TableColumnMenu
            column={column}
            data-testid='status-menu'
            data-analytics-id='STATUS_MENU'
            data-analytics-props='{"col":"status"}'
          >
            {props.withSortItems && (
              <>
                <TableColumnMenuSortItem
                  direction='asc'
                  data-testid='status-sort-asc'
                  data-analytics-id='STATUS_SORT_ASC'
                />
                <TableColumnMenuSortItem
                  direction='desc'
                  data-testid='status-sort-desc'
                  data-analytics-id='STATUS_SORT_DESC'
                />
              </>
            )}
            <TableColumnMenuPinItem data-testid='status-pin' data-analytics-id='STATUS_PIN' />
            <TableColumnMenuHideItem data-testid='status-hide' data-analytics-id='STATUS_HIDE' />
            <TableColumnMenuMoveLeftItem
              data-testid='status-move-left'
              data-analytics-id='STATUS_MOVE_LEFT'
            />
            <TableColumnMenuMoveRightItem
              data-testid='status-move-right'
              data-analytics-id='STATUS_MOVE_RIGHT'
            />
          </TableColumnMenu>
        </>
      ),
      enableSorting: true,
      cell: ctx => ctx.getValue<string>(),
    }),
  ];

  it('lands data-analytics-id on the trigger <button>', () => {
    render(
      <Table<MenuRow>
        data={menuData}
        columns={renderColumnsWithMenu()}
        onSortingChange={rs.fn()}
        onColumnPinningChange={rs.fn()}
        onColumnVisibilityChange={rs.fn()}
        onColumnOrderChange={rs.fn()}
        data-testid='table'
      />,
    );

    const trigger = screen.getByTestId('status-menu');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'STATUS_MENU');
    expect(trigger).toHaveAttribute('data-analytics-props', '{"col":"status"}');
  });

  it('suppresses the DS auto-rendered menu — only the consumer trigger exists', () => {
    render(
      <Table<MenuRow>
        data={menuData}
        columns={renderColumnsWithMenu()}
        onSortingChange={rs.fn()}
        onColumnPinningChange={rs.fn()}
        onColumnVisibilityChange={rs.fn()}
        data-testid='table'
      />,
    );

    const triggers = screen.getAllByRole('button', { name: 'More' });
    expect(triggers).toHaveLength(1);
    expect(triggers[0]).toHaveAttribute('data-analytics-id', 'STATUS_MENU');
  });

  it('resolves clicks on the trigger to the consumer-supplied analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <Table<MenuRow>
        data={menuData}
        columns={renderColumnsWithMenu()}
        onSortingChange={rs.fn()}
        onColumnPinningChange={rs.fn()}
        onColumnVisibilityChange={rs.fn()}
        data-testid='table'
      />,
    );

    await userEvent.click(screen.getByTestId('status-menu'));
    expect(captured).toHaveBeenCalledWith('STATUS_MENU');
  });

  it('lands data-analytics-id and data-analytics-props verbatim on each menu item', async () => {
    render(
      <Table<MenuRow>
        data={menuData}
        columns={renderColumnsWithMenu({ withSortItems: true })}
        onSortingChange={rs.fn()}
        onColumnPinningChange={rs.fn()}
        onColumnVisibilityChange={rs.fn()}
        onColumnOrderChange={rs.fn()}
        data-testid='table'
      />,
    );

    await userEvent.click(screen.getByTestId('status-menu'));

    const sortAsc = await screen.findByTestId('status-sort-asc');
    const sortDesc = screen.getByTestId('status-sort-desc');
    const pin = screen.getByTestId('status-pin');
    const hide = screen.getByTestId('status-hide');
    // 'status' is the last (and second) column in this 2-column table, so
    // MoveLeft is visible and MoveRight is suppressed.
    const moveLeft = screen.getByTestId('status-move-left');

    expect(sortAsc).toHaveAttribute('data-analytics-id', 'STATUS_SORT_ASC');
    expect(sortDesc).toHaveAttribute('data-analytics-id', 'STATUS_SORT_DESC');
    expect(pin).toHaveAttribute('data-analytics-id', 'STATUS_PIN');
    expect(hide).toHaveAttribute('data-analytics-id', 'STATUS_HIDE');
    expect(moveLeft).toHaveAttribute('data-analytics-id', 'STATUS_MOVE_LEFT');
    expect(screen.queryByTestId('status-move-right')).not.toBeInTheDocument();
  });

  it('PinItem swaps label between "Pin" and "Unpin" without losing the analytics-id', async () => {
    const Harness = () => {
      const [columnPinning, setColumnPinning] = useState<{ left?: string[] }>({});
      return (
        <Table<MenuRow>
          data={menuData}
          columns={renderColumnsWithMenu()}
          columnPinning={columnPinning}
          onColumnPinningChange={updater =>
            setColumnPinning(prev => (typeof updater === 'function' ? updater(prev) : updater))
          }
          data-testid='table'
        />
      );
    };
    render(<Harness />);

    await userEvent.click(screen.getByTestId('status-menu'));
    expect(await screen.findByTestId('status-pin')).toHaveTextContent('Pin');
    await userEvent.click(screen.getByTestId('status-pin'));

    // Re-open after state change and re-resolve — Ark UI re-mounts the
    // dropdown content per-open cycle.
    await userEvent.click(screen.getByTestId('status-menu'));
    const pinAfter = await screen.findByTestId('status-pin');
    expect(pinAfter).toHaveTextContent('Unpin');
    expect(pinAfter).toHaveAttribute('data-analytics-id', 'STATUS_PIN');
  });

  it('hides the MoveRightItem when the column is already last', async () => {
    render(
      <Table<MenuRow>
        data={menuData}
        columns={renderColumnsWithMenu()}
        onColumnOrderChange={rs.fn()}
        data-testid='table'
      />,
    );

    await userEvent.click(screen.getByTestId('status-menu'));
    expect(screen.queryByTestId('status-move-right')).not.toBeInTheDocument();
    expect(screen.getByTestId('status-move-left')).toBeInTheDocument();
  });

  it('composes consumer onSelect with internal action and fires the matching callback', async () => {
    const consumerSelect = rs.fn();
    const onColumnVisibilityChange = rs.fn();

    const cols = [
      menuColumnHelper.accessor('name', { header: 'Name' }),
      menuColumnHelper.accessor('status', {
        header: ({ column }) => (
          <TableColumnMenu
            column={column}
            data-testid='status-menu'
            data-analytics-id='STATUS_MENU'
          >
            <TableColumnMenuHideItem
              data-testid='status-hide'
              data-analytics-id='STATUS_HIDE'
              onSelect={consumerSelect}
            />
          </TableColumnMenu>
        ),
        cell: ctx => ctx.getValue<string>(),
      }),
    ];

    render(
      <Table<MenuRow>
        data={menuData}
        columns={cols}
        onColumnVisibilityChange={onColumnVisibilityChange}
        data-testid='table'
      />,
    );

    await userEvent.click(screen.getByTestId('status-menu'));
    await userEvent.click(await screen.findByTestId('status-hide'));

    expect(consumerSelect).toHaveBeenCalledTimes(1);
    expect(onColumnVisibilityChange).toHaveBeenCalled();
  });
});

describe('TableSettingsMenu: trigger analytics seam', () => {
  it('lands data-analytics-id verbatim on the trigger <button>', () => {
    render(
      <Table<Row>
        data={data}
        columns={baseColumns}
        onColumnVisibilityChange={rs.fn()}
        data-testid='table'
      >
        <TableSettingsMenu
          data-analytics-id='SECURITY_TABLE_SETTINGS'
          data-analytics-props='{"page":"security"}'
        />
      </Table>,
    );

    const trigger = screen.getByRole('button', { name: 'Table settings' });
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'SECURITY_TABLE_SETTINGS');
    expect(trigger).toHaveAttribute('data-analytics-props', '{"page":"security"}');
  });

  it('renders exactly one settings trigger when the consumer supplies one', () => {
    render(
      <Table<Row>
        data={data}
        columns={baseColumns}
        onColumnVisibilityChange={rs.fn()}
        data-testid='table'
      >
        <TableSettingsMenu data-analytics-id='SECURITY_TABLE_SETTINGS' />
      </Table>,
    );

    expect(screen.getAllByRole('button', { name: 'Table settings' })).toHaveLength(1);
  });

  it('resolves a real click on the trigger to the consumer analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <Table<Row>
        data={data}
        columns={baseColumns}
        onColumnVisibilityChange={rs.fn()}
        data-testid='table'
      >
        <TableSettingsMenu data-analytics-id='SECURITY_TABLE_SETTINGS' />
      </Table>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Table settings' }));

    expect(captured).toHaveBeenCalledWith('SECURITY_TABLE_SETTINGS');
  });

  it('does not strand the analytics-id on the wrapper element', () => {
    render(
      <Table<Row>
        data={data}
        columns={baseColumns}
        onColumnVisibilityChange={rs.fn()}
        data-testid='table'
      >
        <TableSettingsMenu data-analytics-id='SECURITY_TABLE_SETTINGS' />
      </Table>,
    );

    // The wrapper carries the `settings-menu` testid (derived from the scroll-
    // area container context, so the segment is `table--container--settings-menu`);
    // analytics must live on the inner <button>, not on this wrapper.
    const wrapper = screen.getByTestId('table--container--settings-menu');
    expect(wrapper).not.toHaveAttribute('data-analytics-id');
  });

  it('persists the analytics-id across an open/close transition', async () => {
    render(
      <Table<Row>
        data={data}
        columns={baseColumns}
        onColumnVisibilityChange={rs.fn()}
        data-testid='table'
      >
        <TableSettingsMenu data-analytics-id='SECURITY_TABLE_SETTINGS' />
      </Table>,
    );

    const trigger = screen.getByRole('button', { name: 'Table settings' });
    await userEvent.click(trigger); // open
    await userEvent.keyboard('{Escape}'); // close

    expect(screen.getByRole('button', { name: 'Table settings' })).toHaveAttribute(
      'data-analytics-id',
      'SECURITY_TABLE_SETTINGS',
    );
  });

  it('forwards ref to the trigger <button>', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Table<Row>
        data={data}
        columns={baseColumns}
        onColumnVisibilityChange={rs.fn()}
        data-testid='table'
      >
        <TableSettingsMenu ref={ref} data-analytics-id='SETTINGS_TABLE_SETTINGS' />
      </Table>,
    );

    expect(ref.current).toBe(screen.getByRole('button', { name: 'Table settings' }));
    expect(ref.current?.tagName).toBe('BUTTON');
  });

  it('auto-renders the default trigger without analytics attrs when no consumer instance is supplied', () => {
    render(
      <Table<Row>
        data={data}
        columns={baseColumns}
        onColumnVisibilityChange={rs.fn()}
        data-testid='table'
      />,
    );

    const triggers = screen.getAllByRole('button', { name: 'Table settings' });
    expect(triggers).toHaveLength(1);
    expect(triggers[0]).not.toHaveAttribute('data-analytics-id');
  });
});

describe('TableSettingsMenu items: partial-override analytics', () => {
  interface ItemRow {
    id: string;
    name: string;
    status: string;
    category: string;
  }

  const itemData: ItemRow[] = [{ id: '1', name: 'Alpha', status: 'active', category: 'x' }];
  const helper = createTableColumnHelper<ItemRow>();
  const itemColumns = [
    helper.accessor('name', { header: 'Name' }),
    helper.accessor('status', { header: 'Status' }),
    helper.accessor('category', { header: 'Category' }),
  ];

  const renderMenu = (children: ReactNode) =>
    render(
      <Table<ItemRow>
        data={itemData}
        columns={itemColumns}
        onColumnVisibilityChange={rs.fn()}
        onColumnOrderChange={rs.fn()}
        data-testid='table'
      >
        <TableSettingsMenu data-analytics-id='SETTINGS_TRIGGER'>{children}</TableSettingsMenu>
      </Table>,
    );

  const openMenu = async () =>
    userEvent.click(screen.getByRole('button', { name: 'Table settings' }));

  it('lands item analytics on the Switch root, not the hidden input', async () => {
    renderMenu(
      <TableSettingsMenuItem
        columnId='status'
        data-analytics-id='SETTINGS_COL_STATUS'
        data-analytics-props='{"col":"status"}'
      />,
    );
    await openMenu();

    // Consumer `<TableSettingsMenu>` renders inside `children` → inside ScrollArea's
    // TestIdProvider (base `table--container`), so the cascade base is `table--container`,
    // NOT `table`. (The default-slot menu, with no consumer instance, would be `table--…`.)
    const root = screen.getByTestId('table--container--settings-menu-item-status');
    expect(root).toHaveAttribute('data-analytics-id', 'SETTINGS_COL_STATUS');
    expect(root).toHaveAttribute('data-analytics-props', '{"col":"status"}');
    // The hidden checkbox inside this switch must not receive analytics attrs.
    expect(within(root).getByRole('checkbox')).not.toHaveAttribute('data-analytics-id');
  });

  it('leaves non-overridden columns rendered as default (no analytics)', async () => {
    renderMenu(<TableSettingsMenuItem columnId='status' data-analytics-id='SETTINGS_COL_STATUS' />);
    await openMenu();

    expect(screen.getByTestId('table--container--settings-menu-item-status')).toHaveAttribute(
      'data-analytics-id',
      'SETTINGS_COL_STATUS',
    );
    expect(screen.getByTestId('table--container--settings-menu-item-category')).not.toHaveAttribute(
      'data-analytics-id',
    );
  });

  it('resolves a real click on the overridden toggle to its analytics-id', async () => {
    const captured = captureAnalyticsClicks();
    renderMenu(<TableSettingsMenuItem columnId='status' data-analytics-id='SETTINGS_COL_STATUS' />);
    await openMenu();
    await userEvent.click(screen.getByTestId('table--container--settings-menu-item-status'));

    expect(captured).toHaveBeenCalledWith('SETTINGS_COL_STATUS');
  });

  it('lands reset analytics on the <button>', async () => {
    renderMenu(<TableSettingsMenuReset data-analytics-id='SETTINGS_RESET' />);
    await openMenu();

    const reset = screen.getByTestId('table--container--settings-menu-reset');
    expect(reset.tagName).toBe('BUTTON');
    expect(reset).toHaveAttribute('data-analytics-id', 'SETTINGS_RESET');
  });

  it('lands search analytics on the <input>', async () => {
    renderMenu(<TableSettingsMenuSearch data-analytics-id='SETTINGS_SEARCH' />);
    await openMenu();

    const search = screen.getByTestId('table--container--settings-menu-search');
    expect(search.tagName).toBe('INPUT');
    expect(search).toHaveAttribute('data-analytics-id', 'SETTINGS_SEARCH');
  });

  it('applies analytics to multiple overridden columns independently', async () => {
    renderMenu(
      <>
        <TableSettingsMenuItem columnId='status' data-analytics-id='SETTINGS_COL_STATUS' />
        <TableSettingsMenuItem columnId='category' data-analytics-id='SETTINGS_COL_CATEGORY' />
      </>,
    );
    await openMenu();

    expect(screen.getByTestId('table--container--settings-menu-item-status')).toHaveAttribute(
      'data-analytics-id',
      'SETTINGS_COL_STATUS',
    );
    expect(screen.getByTestId('table--container--settings-menu-item-category')).toHaveAttribute(
      'data-analytics-id',
      'SETTINGS_COL_CATEGORY',
    );
  });

  it('renders the full default menu unchanged when no children are supplied', async () => {
    render(
      <Table<ItemRow>
        data={itemData}
        columns={itemColumns}
        onColumnVisibilityChange={rs.fn()}
        onColumnOrderChange={rs.fn()}
        data-testid='table'
      />,
    );
    await openMenu();

    // No consumer `<TableSettingsMenu>` → the default menu renders in the slot,
    // which sits OUTSIDE ScrollArea, so the cascade base is `table` (not `table--container`).
    // Every column toggle renders; none carry analytics attrs.
    expect(screen.getByTestId('table--settings-menu-item-status')).not.toHaveAttribute(
      'data-analytics-id',
    );
    expect(screen.getByTestId('table--settings-menu-item-category')).not.toHaveAttribute(
      'data-analytics-id',
    );
    expect(screen.getByTestId('table--settings-menu-reset')).not.toHaveAttribute(
      'data-analytics-id',
    );
  });
});

describe('TableSettingsMenu: columnGroups (labeled sections)', () => {
  interface GroupRow {
    id: string;
    name: string;
    status: string;
    category: string;
  }

  const groupData: GroupRow[] = [{ id: '1', name: 'Alpha', status: 'active', category: 'x' }];
  const helper = createTableColumnHelper<GroupRow>();
  const groupColumns = [
    helper.accessor('name', { header: 'Name' }),
    helper.accessor('status', { header: 'Status' }),
    helper.accessor('category', { header: 'Category' }),
  ];

  const renderGrouped = (columnGroups: { label: string; columns: string[] }[]) =>
    render(
      <Table<GroupRow>
        data={groupData}
        columns={groupColumns}
        onColumnVisibilityChange={rs.fn()}
        columnGroups={columnGroups}
        data-testid='table'
      />,
    );

  const openMenu = async () =>
    userEvent.click(screen.getByRole('button', { name: 'Table settings' }));

  it('renders a header per non-empty group and puts ungrouped columns in a trailing section', async () => {
    renderGrouped([
      { label: 'Threat', columns: ['name', 'status'] },
      { label: 'Empty', columns: ['does-not-exist'] },
    ]);
    await openMenu();

    // Group with real columns gets a header; group whose ids are all absent renders nothing.
    expect(screen.getByText('Threat')).toBeInTheDocument();
    expect(screen.queryByText('Empty')).not.toBeInTheDocument();
    // The default pinned/unpinned split is replaced — no "Pinned" label.
    expect(screen.queryByText('Pinned')).not.toBeInTheDocument();

    // Grouped columns and the ungrouped one (category → trailing) all render.
    expect(screen.getByTestId('table--settings-menu-item-name')).toBeInTheDocument();
    expect(screen.getByTestId('table--settings-menu-item-status')).toBeInTheDocument();
    expect(screen.getByTestId('table--settings-menu-item-category')).toBeInTheDocument();
  });
});

describe('TableScrollHandler: table-level composition analytics', () => {
  interface ScrollRow {
    id: string;
    name: string;
    a: string;
    b: string;
  }

  const scrollData: ScrollRow[] = [{ id: '1', name: 'Alpha', a: 'x', b: 'y' }];
  const scrollHelper = createTableColumnHelper<ScrollRow>();
  const scrollColumns = [
    scrollHelper.accessor('name', { header: 'Name', size: 320 }),
    scrollHelper.accessor('a', { header: 'A' }),
    scrollHelper.accessor('b', { header: 'B' }),
  ];

  let restores: Array<() => void> = [];

  // jsdom reports 0 for layout dims; force horizontal overflow so the master
  // column mounts the scroll-controls anchor slot.
  const forceOverflow = () => {
    const props = ['scrollWidth', 'clientWidth'] as const;
    const values: Record<(typeof props)[number], number> = { scrollWidth: 1000, clientWidth: 400 };
    restores = props.map(prop => {
      const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop);
      Object.defineProperty(HTMLElement.prototype, prop, {
        configurable: true,
        value: values[prop],
      });
      return () => {
        if (desc) Object.defineProperty(HTMLElement.prototype, prop, desc);
        else delete (HTMLElement.prototype as Record<string, unknown>)[prop];
      };
    });
  };

  afterEach(() => {
    restores.forEach(restore => restore());
    restores = [];
  });

  it('lands analytics on the real scroll <button>s (table-level child)', async () => {
    forceOverflow();
    render(
      <Table<ScrollRow> data={scrollData} columns={scrollColumns} data-testid='table'>
        <TableScrollHandler>
          <TableScrollHandlerLeft data-testid='scroll-left' data-analytics-id='TBL_SCROLL_LEFT' />
          <TableScrollHandlerRight
            data-testid='scroll-right'
            data-analytics-id='TBL_SCROLL_RIGHT'
            data-analytics-props='{"area":"users"}'
          />
        </TableScrollHandler>
      </Table>,
    );

    const left = await screen.findByTestId('scroll-left');
    const right = await screen.findByTestId('scroll-right');
    expect(left.tagName).toBe('BUTTON');
    expect(left).toHaveAttribute('data-analytics-id', 'TBL_SCROLL_LEFT');
    expect(right).toHaveAttribute('data-analytics-id', 'TBL_SCROLL_RIGHT');
    // Opaque payload forwarded byte-for-byte.
    expect(right).toHaveAttribute('data-analytics-props', '{"area":"users"}');
  });

  it('resolves a real click on an enabled control to its analytics-id', async () => {
    forceOverflow();
    const captured = captureAnalyticsClicks();
    render(
      <Table<ScrollRow> data={scrollData} columns={scrollColumns} data-testid='table'>
        <TableScrollHandler>
          <TableScrollHandlerRight
            data-testid='scroll-right'
            data-analytics-id='TBL_SCROLL_RIGHT'
          />
        </TableScrollHandler>
      </Table>,
    );

    // atStart=true → left disabled; atEnd=false → right enabled.
    await userEvent.click(await screen.findByTestId('scroll-right'));
    expect(captured).toHaveBeenCalledWith('TBL_SCROLL_RIGHT');
  });

  it('renders default controls (no analytics) when no consumer handler is supplied', async () => {
    forceOverflow();
    render(<Table<ScrollRow> data={scrollData} columns={scrollColumns} data-testid='table' />);

    const right = await screen.findByRole('button', { name: 'Scroll right' });
    expect(right).not.toHaveAttribute('data-analytics-id');
  });
});

describe('TableActionBarSelection: bulk action-bar composition analytics', () => {
  // The action bar (a Popover) only opens with a non-empty selection; seed one
  // and keep it controlled so the bar mounts.
  const SelectionHarness: FC<{ children?: ReactNode }> = ({ children }) => {
    const [rowSelection, setRowSelection] = useState<TableRowSelectionState>({ '1': true });
    return (
      <Table<Row>
        data={data}
        columns={baseColumns}
        data-testid='table'
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
      >
        <TableActionBar>{children}</TableActionBar>
      </Table>
    );
  };

  it('gives the action row one tab stop', async () => {
    const width = rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(20);
    const height = rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
    onTestFinished(() => {
      width.mockRestore();
      height.mockRestore();
    });
    render(<SelectionHarness />);
    const bar = await screen.findByRole('toolbar', { name: 'Bulk actions' });
    expect(bar.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
  });

  it('lands data-analytics-id and verbatim data-analytics-props on the real <button>s', async () => {
    render(
      <SelectionHarness>
        <TableActionBarSelection>
          <ActionBarCount />
          <ActionBarSelectAll
            data-testid='bulk-select-all'
            data-analytics-id='BULK_SELECT_ALL'
            data-analytics-props='{"area":"users"}'
          />
          <ActionBarSeparator />
          <ActionBarClear data-testid='bulk-clear' data-analytics-id='BULK_CLEAR' />
        </TableActionBarSelection>
      </SelectionHarness>,
    );

    const selectAll = await screen.findByTestId('bulk-select-all');
    const clear = await screen.findByTestId('bulk-clear');
    expect(selectAll.tagName).toBe('BUTTON');
    expect(clear.tagName).toBe('BUTTON');
    expect(selectAll).toHaveAttribute('data-analytics-id', 'BULK_SELECT_ALL');
    // Opaque payload forwarded byte-for-byte.
    expect(selectAll).toHaveAttribute('data-analytics-props', '{"area":"users"}');
    expect(clear).toHaveAttribute('data-analytics-id', 'BULK_CLEAR');
  });

  it('resolves a real click to its analytics-id and still runs the DS action', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <SelectionHarness>
        <TableActionBarSelection>
          <ActionBarSelectAll data-testid='bulk-select-all' data-analytics-id='BULK_SELECT_ALL' />
          <ActionBarClear data-testid='bulk-clear' data-analytics-id='BULK_CLEAR' />
        </TableActionBarSelection>
      </SelectionHarness>,
    );

    // Seeded selection is a single row → "Select all" is enabled.
    await userEvent.click(await screen.findByTestId('bulk-select-all'));
    expect(captured).toHaveBeenCalledWith('BULK_SELECT_ALL');
    // DS action ran: every row is now selected.
    expect(screen.getAllByRole('checkbox').every(cb => (cb as HTMLInputElement).checked)).toBe(
      true,
    );
  });

  it('composes the consumer onClick before the DS action; preventDefault opts out', async () => {
    const consumerClick = rs.fn();
    render(
      <SelectionHarness>
        <TableActionBarSelection>
          <ActionBarClear
            data-testid='bulk-clear'
            data-analytics-id='BULK_CLEAR'
            onClick={e => {
              consumerClick();
              e.preventDefault();
            }}
          />
        </TableActionBarSelection>
      </SelectionHarness>,
    );

    const clear = await screen.findByTestId('bulk-clear');
    await userEvent.click(clear);

    expect(consumerClick).toHaveBeenCalledTimes(1);
    // preventDefault skipped resetRowSelection → the seeded row stays selected.
    expect(screen.getAllByRole('checkbox').some(cb => (cb as HTMLInputElement).checked)).toBe(true);
  });

  it('injects the live selection count into ActionBarCount', async () => {
    render(
      <SelectionHarness>
        <TableActionBarSelection>
          <div>
            <ActionBarCount data-testid='bulk-count' />
          </div>
        </TableActionBarSelection>
      </SelectionHarness>,
    );

    expect(await screen.findByTestId('bulk-count')).toHaveTextContent('1 selected');
    expect(screen.getByRole('toolbar', { name: 'Bulk actions' })).toBeInTheDocument();
  });

  it('renders the default block (no analytics) when no override is supplied', async () => {
    render(<SelectionHarness />);

    const selectAll = await screen.findByRole('button', { name: 'Select all' });
    expect(selectAll).not.toHaveAttribute('data-analytics-id');
  });
});

describe('SelectAllHeaderCell: header checkbox states', () => {
  // Regression coverage for the header select-all checkbox's own click
  // handler and its three visual states — distinct from the bulk-action-bar
  // tests above, which only exercise `toggleAllRowsSelected` via a different
  // code path (the action bar's "Select all" button), never the header
  // checkbox itself.
  const SelectAllHarness: FC = () => {
    const [rowSelection, setRowSelection] = useState<TableRowSelectionState>({});
    return (
      <Table<Row>
        data={data}
        columns={baseColumns}
        data-testid='table'
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
      />
    );
  };

  it('is unchecked when no rows are selected', () => {
    render(<SelectAllHarness />);

    // Note: `.indeterminate` isn't asserted here — Ark UI only syncs that DOM
    // property on a post-mount re-render (confirmed empirically), so it
    // reads `false` on first render regardless of the computed value and
    // would pass even for a broken component. The other tests below all
    // assert `.indeterminate` after a real interaction, which does force the
    // sync.
    const header = screen.getAllByRole('checkbox')[0] as HTMLInputElement;
    expect(header.checked).toBe(false);
  });

  it('is indeterminate when some (but not all) rows are selected', async () => {
    render(<SelectAllHarness />);

    const [, firstRow] = screen.getAllByRole('checkbox');
    await userEvent.click(firstRow as HTMLInputElement);

    const header = screen.getAllByRole('checkbox')[0] as HTMLInputElement;
    expect(header.checked).toBe(false);
    expect(header.indeterminate).toBe(true);
  });

  it('is checked, not indeterminate, when all rows are selected', async () => {
    render(<SelectAllHarness />);

    const [header, ...rows] = screen.getAllByRole('checkbox') as HTMLInputElement[];
    for (const row of rows) {
      await userEvent.click(row);
    }
    expect(header.checked).toBe(true);
    expect(header.indeterminate).toBe(false);
  });

  it('clicking the header toggles between all-selected and none-selected', async () => {
    render(<SelectAllHarness />);

    const header = screen.getAllByRole('checkbox')[0] as HTMLInputElement;

    await userEvent.click(header);
    expect(screen.getAllByRole('checkbox').every(cb => (cb as HTMLInputElement).checked)).toBe(
      true,
    );

    await userEvent.click(header);
    expect(screen.getAllByRole('checkbox').every(cb => !(cb as HTMLInputElement).checked)).toBe(
      true,
    );
    // Deselect-all must clear indeterminate too, not just `checked` — this is
    // the interaction path where a row-model-unscoped `indeterminate` (e.g.
    // TanStack's `getIsSomeRowsSelected()`, which is pure `rowSelection`
    // key-presence) would get stuck forever on a stale/ghost selection id.
    expect(header.indeterminate).toBe(false);
  });
});

describe('TableSettingsMenu: onSettingsOpenChange', () => {
  it('fires with true when the settings menu opens and false when it closes', async () => {
    const onSettingsOpenChange = rs.fn();
    render(
      <Table
        data={data}
        columns={baseColumns}
        onColumnVisibilityChange={rs.fn()}
        onSettingsOpenChange={onSettingsOpenChange}
        data-testid='table'
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Table settings' });

    await userEvent.click(trigger);
    expect(onSettingsOpenChange).toHaveBeenLastCalledWith(true);
    // The menu takes focus and registers its Escape listener on the frame after it opens.
    await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());

    await userEvent.keyboard('{Escape}');
    expect(onSettingsOpenChange).toHaveBeenLastCalledWith(false);
  });
});

describe('TableSettingsMenu: deferColumnVisibility', () => {
  const DeferHarness: FC<{ onChange: (v: Record<string, boolean>) => void }> = ({ onChange }) => {
    const [visibility, setVisibility] = useState<Record<string, boolean>>({});
    return (
      <Table
        data={data}
        columns={baseColumns}
        columnVisibility={visibility}
        onColumnVisibilityChange={updater => {
          const next = typeof updater === 'function' ? updater(visibility) : updater;
          setVisibility(next);
          onChange(next);
        }}
        defaultColumnVisibility={{}}
        deferColumnVisibility
        data-testid='table'
      />
    );
  };

  const statusHeader = () => screen.queryByRole('columnheader', { name: /Status/ });

  it('holds a toggle in the menu and applies it once, on close', async () => {
    const onChange = rs.fn();
    render(<DeferHarness onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Table settings' }));
    await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());

    const item = screen.getByTestId('table--settings-menu-item-status');
    await userEvent.click(item);

    // The switch reflects the choice; the table does not, yet.
    expect(within(item).getByRole('checkbox')).not.toBeChecked();
    expect(statusHeader()).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    await userEvent.keyboard('{Escape}');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ status: false }));
    expect(statusHeader()).not.toBeInTheDocument();
  });

  it('holds Reset to default in the draft too, then applies it on close', async () => {
    const onChange = rs.fn();
    render(<DeferHarness onChange={onChange} />);
    const trigger = screen.getByRole('button', { name: 'Table settings' });
    await userEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
    await userEvent.click(screen.getByTestId('table--settings-menu-item-status'));
    await userEvent.keyboard('{Escape}');
    expect(statusHeader()).not.toBeInTheDocument();

    await userEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
    const reset = screen.getByRole('button', { name: 'Reset to default' });
    await userEvent.click(reset);

    const item = screen.getByTestId('table--settings-menu-item-status');
    expect(within(item).getByRole('checkbox')).toBeChecked();
    // Already at default once drafted, though the table still hides the column.
    expect(reset).toBeDisabled();
    expect(statusHeader()).not.toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(statusHeader()).toBeInTheDocument();
    // Exactly the default, not an explicit entry per column: consumers compare
    // the object (a saved view would otherwise read as modified).
    expect(onChange).toHaveBeenLastCalledWith({});
  });

  it('writes nothing when a toggle is switched back before close', async () => {
    const onChange = rs.fn();
    render(<DeferHarness onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Table settings' }));
    await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());

    const item = screen.getByTestId('table--settings-menu-item-status');
    await userEvent.click(item);
    await userEvent.click(item);
    await userEvent.keyboard('{Escape}');

    expect(onChange).not.toHaveBeenCalled();
  });

  const InitialHarness: FC<{
    initial: Record<string, boolean>;
    onChange: (v: Record<string, boolean>) => void;
    defer?: boolean;
  }> = ({ initial, onChange, defer = true }) => {
    const [visibility, setVisibility] = useState<Record<string, boolean>>(initial);
    return (
      <Table
        data={data}
        columns={baseColumns}
        columnVisibility={visibility}
        onColumnVisibilityChange={updater => {
          const next = typeof updater === 'function' ? updater(visibility) : updater;
          setVisibility(next);
          onChange(next);
        }}
        defaultColumnVisibility={{}}
        deferColumnVisibility={defer}
        data-testid='table'
      />
    );
  };

  const openMenu = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Table settings' }));
    await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
  };
  const menuItem = (id: string) => screen.getByTestId(`table--settings-menu-item-${id}`);

  it('writes nothing for a reset of a table already at its default', async () => {
    const onChange = rs.fn();
    render(<DeferHarness onChange={onChange} />);
    await openMenu();
    await userEvent.click(menuItem('status'));
    await userEvent.click(screen.getByRole('button', { name: 'Reset to default' }));
    await userEvent.keyboard('{Escape}');

    expect(onChange).not.toHaveBeenCalled();
  });

  it('writes what the same steps write without deferral: reset, then hide', async () => {
    const steps = async () => {
      await openMenu();
      await userEvent.click(screen.getByRole('button', { name: 'Reset to default' }));
      await userEvent.click(menuItem('status'));
      await userEvent.keyboard('{Escape}');
    };
    const deferred = rs.fn();
    const { unmount } = render(
      <InitialHarness initial={{ status: false, category: true }} onChange={deferred} />,
    );
    await steps();
    unmount();
    const immediate = rs.fn();
    render(
      <InitialHarness
        initial={{ status: false, category: true }}
        onChange={immediate}
        defer={false}
      />,
    );
    await steps();

    expect(deferred).toHaveBeenCalledTimes(1);
    expect(deferred.mock.lastCall?.[0]).toEqual(immediate.mock.lastCall?.[0]);
  });

  it('keeps Reset enabled after a toggle is switched back, as without deferral', async () => {
    // An explicit entry the default lacks: the table is not at its default object.
    render(<InitialHarness initial={{ name: true }} onChange={rs.fn()} />);
    await openMenu();
    const reset = screen.getByRole('button', { name: 'Reset to default' });
    expect(reset).toBeEnabled();
    await userEvent.click(menuItem('status'));
    await userEvent.click(menuItem('status'));
    expect(reset).toBeEnabled();
  });

  it('applies on an outside click and on the trigger, not only on Escape', async () => {
    const onChange = rs.fn();
    render(<DeferHarness onChange={onChange} />);
    await openMenu();
    await userEvent.click(menuItem('status'));
    await userEvent.click(document.body);
    await waitFor(() => expect(statusHeader()).not.toBeInTheDocument());

    await openMenu();
    await userEvent.click(menuItem('status'));
    await userEvent.click(screen.getByRole('button', { name: 'Table settings' }));
    await waitFor(() => expect(statusHeader()).toBeInTheDocument());
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

describe('Last row bottom border (container frame owns the bottom edge)', () => {
  const getRows = () => screen.getAllByTestId('tbl--container--row');

  it('drops the bottom border on the last data row only', () => {
    render(<Table data={data} columns={baseColumns} getRowId={row => row.id} data-testid='tbl' />);

    const rows = getRows();
    const [firstRow, lastRow] = [rows[0], rows[rows.length - 1]];

    for (const cell of within(lastRow).getAllByRole('cell')) {
      expect(cell.className).toMatch(/\bborder-b-0\b/);
    }
    for (const cell of within(firstRow).getAllByRole('cell')) {
      expect(cell.className).not.toMatch(/\bborder-b-0\b/);
    }
  });

  it('keeps the bottom border on the last data row while more rows are loading', () => {
    render(
      <Table
        data={data}
        columns={baseColumns}
        getRowId={row => row.id}
        isLoading
        data-testid='tbl'
      />,
    );

    const rows = getRows();
    const lastRow = rows[rows.length - 1];

    for (const cell of within(lastRow).getAllByRole('cell')) {
      expect(cell.className).not.toMatch(/\bborder-b-0\b/);
    }
  });

  it('moves the dropped border to the expanded content when the last row is expanded', async () => {
    const user = userEvent.setup();
    render(
      <Table
        data={data}
        columns={baseColumns}
        getRowId={row => row.id}
        renderExpandedRow={row => <div>Details {row.original.name}</div>}
        data-testid='tbl'
      />,
    );

    const rows = getRows();
    const lastRow = rows[rows.length - 1];
    await user.click(within(lastRow).getByRole('button', { name: 'Expand row' }));

    const expanded = screen.getByTestId('tbl--container--row-expanded');
    const contentCell = within(expanded).getByText('Details Bravo').closest('td');
    expect(contentCell?.className).toMatch(/\bborder-b-0\b/);

    // The parent row now sits above its own content, so it keeps its separator
    const parentDataCells = within(lastRow)
      .getAllByRole('cell')
      .filter(cell => !cell.querySelector('[aria-label="Collapse row"]'));
    for (const cell of parentDataCells) {
      expect(cell.className).not.toMatch(/\bborder-b-0\b/);
    }
  });
});

describe('Loading skeleton bottom border', () => {
  it('drops the bottom border on the last skeleton row', () => {
    render(<Table data={[]} columns={baseColumns} isLoading data-testid='tbl' />);

    const skeletonRows = screen
      .getByTestId('tbl--container--body')
      .querySelectorAll('tr[data-loading-position]');
    const lastRow = skeletonRows[skeletonRows.length - 1];
    const cells = lastRow?.querySelectorAll('td') ?? [];
    expect(cells.length).toBeGreaterThan(0);

    for (const cell of cells) {
      expect(cell.className).toMatch(/\bborder-b-0\b/);
    }
  });
});

describe('Column widths follow the rendered order', () => {
  const widthColumns = [
    columnHelper.accessor('name', { header: 'Name', size: 100 }),
    columnHelper.accessor('status', { header: 'Status', size: 200 }),
    columnHelper.accessor('id', { header: 'Id', size: 300 }),
  ];

  const readTable = () => {
    const table = screen.getByTestId('tbl').querySelector('table') as HTMLTableElement;
    return {
      headers: [...table.querySelectorAll('thead th')].map(th => (th.textContent ?? '').trim()),
      widths: [...table.querySelectorAll('colgroup col')].map(col => col.style.width),
    };
  };

  // The header row and the body cells hoist the pinned regions to the front;
  // the column order on its own does not. Pinning a column that is not already
  // sitting in its pinned position used to leave every <col> one place off.
  it('keeps each width with its own header when a later column is pinned', () => {
    render(
      <Table
        data={data}
        columns={widthColumns}
        getRowId={row => row.id}
        columnPinning={{ left: ['id'] }}
        data-testid='tbl'
      />,
    );

    expect(readTable()).toEqual({
      headers: ['Name', 'Id', 'Status'],
      widths: ['100px', '300px', '200px'],
    });
  });
});

describe('Row reordering inside sub-row groups', () => {
  interface GroupedRow extends Row {
    children?: GroupedRow[];
  }

  const groupedData: GroupedRow[] = [
    {
      id: 'g1',
      name: 'Group 1',
      status: '',
      children: [
        { id: 'a', name: 'Alpha', status: 'active' },
        { id: 'b', name: 'Bravo', status: 'active' },
      ],
    },
    { id: 'g2', name: 'Group 2', status: '', children: [] },
  ];

  const renderGrouped = (showEmptyGroups?: boolean) =>
    render(
      <Table<GroupedRow>
        data={groupedData}
        columns={baseColumns as never}
        getRowId={row => row.id}
        getSubRows={row => row.children}
        renderGroupRow={row => row.original.name}
        expanded
        onRowReorder={rs.fn()}
        showEmptyGroups={showEmptyGroups}
        data-testid='tbl'
      />,
    );

  const rowById = (id: string) =>
    screen
      .getAllByTestId('tbl--container--row')
      .find(row => row.getAttribute('data-row-id') === id) as HTMLElement;
  const isSortable = (row: HTMLElement) => !!row.querySelector('[aria-roledescription="sortable"]');
  const isGroupRow = (row: HTMLElement) => !!row.querySelector('td[aria-hidden="true"]');

  it('lets the rows inside a group move, but not the group row', () => {
    renderGrouped();

    expect(isGroupRow(rowById('g1'))).toBe(true);
    expect(isSortable(rowById('g1'))).toBe(false);
    expect(isSortable(rowById('a'))).toBe(true);
    expect(isSortable(rowById('b'))).toBe(true);
  });

  it('renders a group with no rows as a plain row by default', () => {
    renderGrouped();

    expect(isGroupRow(rowById('g2'))).toBe(false);
  });

  it('renders a group with no rows as a group row with showEmptyGroups', () => {
    renderGrouped(true);

    expect(isGroupRow(rowById('g2'))).toBe(true);
    expect(isSortable(rowById('g2'))).toBe(false);
  });

  // Two data columns (Name, Status) behind the drag-handle system column.
  const DATA_COLUMN_COUNT = 2;

  it('locks a row for which getRowCanDrag returns false: disabled grip, not sortable', () => {
    render(
      <Table<GroupedRow>
        data={groupedData}
        columns={baseColumns as never}
        getRowId={row => row.id}
        getSubRows={row => row.children}
        expanded
        onRowReorder={rs.fn()}
        getRowCanDrag={row => row.original.id !== 'a'}
        data-testid='tbl'
      />,
    );

    const locked = rowById('a');
    expect(isSortable(locked)).toBe(false);
    expect(locked.querySelector('svg')).toHaveClass('cursor-not-allowed', 'opacity-50');
    expect(locked.querySelector('.cursor-grab')).toBeNull();
    expect(isSortable(rowById('b'))).toBe(true);
    expect(rowById('b').querySelector('svg')).not.toHaveClass('opacity-50');
  });

  it("renders renderGroupRow across the data columns with groupRowSpan 'full'", () => {
    render(
      <Table<GroupedRow>
        data={groupedData}
        columns={baseColumns as never}
        getRowId={row => row.id}
        getSubRows={row => row.children}
        renderGroupRow={row => <span data-testid={`group-${row.id}`}>{row.original.name}</span>}
        groupRowSpan='full'
        showEmptyGroups
        expanded
        onRowReorder={rs.fn()}
        data-testid='tbl'
      />,
    );

    for (const id of ['g1', 'g2']) {
      const cell = screen.getByTestId(`group-${id}`).closest('td');
      expect(cell).toHaveAttribute('colspan', String(DATA_COLUMN_COUNT));
      // Drag-handle cell + the spanning cell — no filler cells.
      expect(rowById(id).querySelectorAll('td')).toHaveLength(2);
    }
  });

  it('keeps the expand column ahead of the drag handle with groupExpandColumn', () => {
    render(
      <Table<GroupedRow>
        data={groupedData}
        columns={baseColumns as never}
        getRowId={row => row.id}
        getSubRows={row => row.children}
        renderGroupRow={row => <span data-testid={`group-${row.id}`}>{row.original.name}</span>}
        groupRowSpan='full'
        groupExpandColumn
        showEmptyGroups
        expanded
        onExpandedChange={rs.fn()}
        onRowReorder={rs.fn()}
        data-testid='tbl'
      />,
    );

    // Expand + drag-handle cells, then the spanning cell.
    const group = rowById('g1');
    expect(group.querySelectorAll('td')).toHaveLength(3);
    expect(group.querySelector('td')?.querySelector('[aria-expanded="true"]')).not.toBeNull();
    expect(screen.getByTestId('group-g1').closest('td')).toHaveAttribute(
      'colspan',
      String(DATA_COLUMN_COUNT),
    );

    // The toggle is for groups with rows only; the rows inside keep their grip in the second cell.
    expect(rowById('g2').querySelector('[aria-expanded]')).toBeNull();
    const row = rowById('a');
    expect(row.querySelector('[aria-expanded]')).toBeNull();
    expect(row.querySelectorAll('td')[1]).toHaveAttribute('aria-roledescription', 'sortable');
  });

  it('renders a row as one spanning cell when renderFullWidthRow returns content', () => {
    render(
      <Table<GroupedRow>
        data={groupedData}
        columns={baseColumns as never}
        getRowId={row => row.id}
        getSubRows={row => row.children}
        renderGroupRow={row => row.original.name}
        expanded
        onRowReorder={rs.fn()}
        renderFullWidthRow={row =>
          row.original.id === 'a' ? <span data-testid='banner'>Banner</span> : undefined
        }
        data-testid='tbl'
      />,
    );

    const cell = screen.getByTestId('banner').closest('td');
    expect(cell).toHaveAttribute('colspan', String(DATA_COLUMN_COUNT));
    expect(rowById('a').querySelectorAll('td')).toHaveLength(2);
    expect(rowById('b').querySelectorAll('td')).toHaveLength(1 + DATA_COLUMN_COUNT);
  });

  it('shows no grip on a locked full-width row, a disabled one on a locked regular row', () => {
    render(
      <Table<GroupedRow>
        data={groupedData}
        columns={baseColumns as never}
        getRowId={row => row.id}
        getSubRows={row => row.children}
        renderGroupRow={row => row.original.name}
        expanded
        onRowReorder={rs.fn()}
        renderFullWidthRow={row => (row.original.id === 'a' ? 'Banner' : undefined)}
        getRowCanDrag={() => false}
        data-testid='tbl'
      />,
    );

    expect(rowById('a').querySelectorAll('td')).toHaveLength(2);
    expect(rowById('a').querySelector('svg')).toBeNull();
    expect(rowById('b').querySelector('svg')).toHaveClass('cursor-not-allowed');
  });
});

describe('Agent cell', () => {
  const agentColumns = [
    columnHelper.accessor('name', {
      header: 'Agent',
      cell: ctx => (
        <AgentItem agent='radar' data-testid={`agent-${ctx.row.original.id}`}>
          <AvatarContent>
            <AvatarName>{ctx.getValue<string>()}</AvatarName>
          </AvatarContent>
        </AgentItem>
      ),
    }),
  ];

  it.each([
    ['master cell', { meta: { resizeType: 'cut' as const } }],
    [
      'master cell with actions',
      { meta: { renderMenuAction: () => <button type='button'>⋯</button> } },
    ],
  ])('clips only the width of the %s, so the glyph can rise above the line', (_, extra) => {
    render(<Table data={data} columns={[{ ...agentColumns[0], ...extra }]} />);

    const wrapper = screen.getByTestId('agent-1').parentElement;
    expect(screen.getByTestId('agent-1--glyph')).toHaveAttribute('width', '20');
    expect(wrapper).toHaveClass('overflow-x-clip');
    expect(wrapper).not.toHaveClass('overflow-hidden');
  });
});

describe('Table: column order after a reset', () => {
  const columns = [
    columnHelper.accessor('id', { header: 'Id', cell: ctx => ctx.getValue<string>() }),
    columnHelper.accessor('name', { header: 'Name', cell: ctx => ctx.getValue<string>() }),
    columnHelper.accessor('status', { header: 'Status', cell: ctx => ctx.getValue<string>() }),
  ];
  const OrderHarness: FC = () => {
    const [order, setOrder] = useState<string[]>(['id', 'status', 'name']);
    return (
      <Table
        data={data}
        columns={columns}
        columnOrder={order}
        onColumnOrderChange={updater =>
          setOrder(typeof updater === 'function' ? updater(order) : updater)
        }
        defaultColumnOrder={[]}
        data-testid='table'
      />
    );
  };
  const headers = () =>
    screen.getAllByRole('columnheader').map(h => h.textContent?.match(/Id|Name|Status/)?.[0]);

  it('is idle once reset, and the columns still move', async () => {
    render(<OrderHarness />);
    expect(headers()).toEqual(['Id', 'Status', 'Name']);

    await userEvent.click(screen.getByRole('button', { name: 'Table settings' }));
    await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
    const reset = screen.getByRole('button', { name: 'Reset to default' });
    await userEvent.click(reset);
    // The reset stores only the pinned master column; the rest is the default order.
    expect(headers()).toEqual(['Id', 'Name', 'Status']);
    expect(reset).toBeDisabled();
    await userEvent.keyboard('{Escape}');

    const nameHeader = screen.getByRole('columnheader', { name: /Name/ });
    await userEvent.click(within(nameHeader).getByRole('button', { name: 'More' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Move right' }));
    expect(headers()).toEqual(['Id', 'Status', 'Name']);
  });
});

describe('Empty state layout', () => {
  it('does not stretch the header when data is empty', () => {
    render(
      <Table data={[]} columns={baseColumns} data-testid='tbl' virtualized='container'>
        <TableEmptyState>
          <div>No results</div>
        </TableEmptyState>
      </Table>,
    );

    const table = screen.getByRole('table');
    expect(table.className).not.toMatch(/\bh-full\b/);
    expect(screen.getByText('No results')).toBeInTheDocument();
  });

  it('keeps h-full when the table has rows', () => {
    render(
      <Table data={data} columns={baseColumns} data-testid='tbl' virtualized='container'>
        <TableEmptyState>
          <div>No results</div>
        </TableEmptyState>
      </Table>,
    );

    const table = screen.getByRole('table');
    expect(table.className).toMatch(/\bh-full\b/);
    expect(screen.queryByText('No results')).not.toBeInTheDocument();
  });

  it('ends a container body with a filler row that takes the spare height', () => {
    render(<Table data={data} columns={baseColumns} virtualized='container' />);

    const lastRow = screen.getByRole('table').querySelector('tbody > tr:last-child');
    expect(lastRow).toHaveAttribute('aria-hidden', 'true');
    expect(lastRow?.className).toMatch(/\bh-full\b/);
    expect(lastRow?.children).toHaveLength(baseColumns.length);
  });

  it('ends a non-virtualized body with the filler row too', () => {
    render(<Table data={data} columns={baseColumns} />);

    const lastRow = screen.getByRole('table').querySelector('tbody > tr:last-child');
    expect(lastRow).toHaveAttribute('aria-hidden', 'true');
    expect(lastRow?.className).toMatch(/\bh-full\b/);
  });

  it('renders no filler row in window virtualization', () => {
    const { container } = render(<Table data={data} columns={baseColumns} virtualized='window' />);

    expect(container.querySelector('tr[aria-hidden].h-full')).toBeNull();
  });
});
