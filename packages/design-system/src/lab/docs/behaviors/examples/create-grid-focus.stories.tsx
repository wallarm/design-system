import { useState } from 'react';

import {
  createGridFocus,
  definePrimitive,
  type GridCell,
  type GridFocusReason,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn, focusRingClasses, listPanelClasses } from '../../../../recipes';

// The primitive of the "createGridFocus" page, as the page writes it: a data grid with one tab
// stop, cells it skips, and a callback that hears each move with its reason.

interface MoveDetails {
  from: GridCell | null;
  reason: GridFocusReason;
  shift: boolean;
}

interface DataGridOptions {
  rows: number;
  cols: number;
  disabled?: (cell: GridCell) => boolean;
  onCellMove?: (cell: GridCell, details: MoveDetails) => void;
}

interface DataGridState {
  /** The active cell, or `null` before the grid is entered. */
  active: GridCell | null;
}

const dataGrid = definePrimitive({
  name: 'data-grid',
  options: { rows: 'number', cols: 'number', disabled: 'value', onCellMove: 'callback' },
  state: (_options: DataGridOptions): DataGridState => ({ active: null }),
  api: ctx => {
    const isDisabled = (cell: GridCell) => ctx.options().disabled?.(cell) ?? false;
    const grid = createGridFocus<DataGridState>(ctx, {
      key: 'active',
      rows: () => ctx.options().rows,
      cols: () => ctx.options().cols,
      disabled: isDisabled,
      onMove: (cell, { from, reason, shift }) =>
        ctx.options().onCellMove?.(cell, { from, reason, shift }),
    });
    return { grid, isDisabled };
  },
  slots: {
    root: { role: 'grid' },
    cell: {
      role: 'gridcell',
      focus: 'roving',
      props: slotProps<GridCell & { value: string }>({ value: true, row: 'number', col: 'number' }),
      // A skipped cell has no tabindex, so a click on it can't focus it either.
      attrs: (state, { api, props }) =>
        api.isDisabled(props)
          ? { 'aria-disabled': true }
          : {
              tabIndex: api.grid.tabIndex(state, props),
              'data-active': api.grid.isActive(state, props) ? '' : undefined,
            },
      on: {
        keydown: (event, { api }) => api.grid.keydown(event),
        pointerdown: (event, { api, props }) =>
          api.grid.focus(props, { reason: 'item-press', event }),
      },
      bind: (el, { api, props }) => api.grid.bind(el, props),
    },
  },
});

const DataGrid = createParts(dataGrid, { root: 'table', cell: 'td' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Focus and keys/createGridFocus',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

// Token classes of the DS Table (`components/Table/classes.ts`): header and body cells.
const frame = cn(listPanelClasses, 'w-fit');
const table = 'border-separate border-spacing-0 text-start';
const headCell = cn(
  'bg-bg-light-primary py-4 ps-16 pe-4 text-start text-xs font-medium text-text-secondary',
  'whitespace-nowrap',
);
const cell = cn(
  'border-t border-border-primary-light bg-bg-surface-2 px-16 py-8 text-sm text-text-primary',
  'cursor-default select-none data-active:bg-states-brand-active',
  'aria-disabled:text-text-secondary',
  focusRingClasses,
  'focus-visible:ring-2 focus-visible:ring-inset',
);
const column = 'flex flex-col items-start gap-8';
const status = 'text-sm text-text-secondary';

const COLUMNS = ['Source', 'Action', 'Scope', 'Hits'];
const RULES = [
  ['10.0.0.1', 'Block', 'All', '1 204'],
  ['10.0.0.2', 'Allow', 'api.example.com', '87'],
  ['192.0.2.0/24', 'Block', 'login.example.com', '15 930'],
  ['198.51.100.7', 'Allow', 'All', '3'],
  ['203.0.113.0/24', 'Block', 'cdn.example.com', '642'],
];

const describeMove = (cell: GridCell, { reason, shift }: MoveDetails) =>
  `Row ${cell.row + 1}, ${COLUMNS[cell.col]} · ${reason}${shift ? ' · Shift' : ''}`;

/** Tab into the grid: focus lands on 10.0.0.1. Arrows move a cell, Home and End go to the row's ends, Control+Home and Control+End (Command on a Mac) to the grid's corners. Click a cell to move there: the line below reports `item-press`. */
export const Basic: StoryFn<typeof meta> = () => {
  const [move, setMove] = useState('Not entered yet');
  const handleCellMove = (cell: GridCell, details: MoveDetails) =>
    setMove(describeMove(cell, details));

  return (
    <div className={column} data-testid='create-grid-focus-basic'>
      <div className={frame}>
        <DataGrid.Root
          rows={RULES.length}
          cols={COLUMNS.length}
          onCellMove={handleCellMove}
          aria-label='Rules'
          className={table}
        >
          <thead>
            <tr>
              {COLUMNS.map(name => (
                <th key={name} className={headCell}>
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {RULES.map((rule, row) => (
              <tr key={rule[0]}>
                {rule.map((text, col) => (
                  <DataGrid.Cell
                    key={COLUMNS[col]}
                    value={`${row}:${col}`}
                    row={row}
                    col={col}
                    className={cell}
                  >
                    {text}
                  </DataGrid.Cell>
                ))}
              </tr>
            ))}
          </tbody>
        </DataGrid.Root>
      </div>
      <output className={status} data-testid='create-grid-focus-basic-move'>
        {move}
      </output>
    </div>
  );
};

const APPS = ['Storefront', 'Payments API', 'Admin panel'];
const ATTACKS = ['SQLi', 'XSS', 'RCE', 'GraphQL'];
// Admin panel has no GraphQL endpoint, and Storefront runs no code from requests.
const NOT_APPLICABLE = ['0:2', '2:3'];
const COVERAGE = [
  ['On', 'On', '—', 'Off'],
  ['On', 'Off', 'On', 'On'],
  ['On', 'On', 'On', '—'],
];
const notApplicable = ({ row, col }: GridCell) => NOT_APPLICABLE.includes(`${row}:${col}`);

/** Click Storefront's SQLi cell and press Right Arrow twice: focus jumps over the dash under RCE to GraphQL. Down from Payments API's GraphQL stays put, since Admin panel's GraphQL is skipped and there's no row below it. A click on a dash does nothing. */
export const DisabledCells: StoryFn<typeof meta> = () => (
  <div className={frame} data-testid='create-grid-focus-disabled'>
    <DataGrid.Root
      rows={APPS.length}
      cols={ATTACKS.length}
      disabled={notApplicable}
      aria-label='Attack coverage'
      className={table}
    >
      <thead>
        <tr>
          <th className={headCell}>Application</th>
          {ATTACKS.map(name => (
            <th key={name} className={headCell}>
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {APPS.map((app, row) => (
          <tr key={app}>
            <th scope='row' className={cn(cell, 'text-start font-medium')}>
              {app}
            </th>
            {COVERAGE[row]?.map((text, col) => (
              <DataGrid.Cell
                key={ATTACKS[col]}
                value={`${row}:${col}`}
                row={row}
                col={col}
                className={cell}
              >
                {text}
              </DataGrid.Cell>
            ))}
          </tr>
        ))}
      </tbody>
    </DataGrid.Root>
  </div>
);
