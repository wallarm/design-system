import { useState } from 'react';

import {
  type CellRange,
  type CellRangeReason,
  type ChangeDetails,
  createCellRange,
  createChange,
  createGridFocus,
  definePrimitive,
  type GridCell,
  slotProps,
  textToCells,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  kbdRecipe,
  listPanelClasses,
} from '../../../../recipes';

// The primitive of the "createCellRange" page, as the page writes it: a small sheet whose cells
// are selected as a rectangle, copied as tab-separated text and pasted back.

interface SheetOptions {
  /** Each row's values, as text. */
  cells: string[][];
  /** Hears the cells after a paste. */
  onCellsChange?: (cells: string[][]) => void;
  /** The selected cells, when the app owns them; `null` for the active cell alone. */
  range?: CellRange | null;
  /** Hears each change of the range, with its reason. */
  onRangeChange?: (range: CellRange | null, details: ChangeDetails<CellRangeReason>) => void;
}

interface SheetState {
  active: GridCell | null;
  range: CellRange | null;
}

const sheet = definePrimitive({
  name: 'sheet',
  controlled: ['range'],
  options: { cells: 'value', onCellsChange: 'callback' },
  state: (_options: SheetOptions): SheetState => ({ active: null, range: null }),
  api: ctx => {
    const change = createChange(ctx);
    const size = {
      rows: () => ctx.options().cells.length,
      cols: () => ctx.options().cells[0]?.length ?? 0,
    };
    const grid = createGridFocus<SheetState>(ctx, { key: 'active', ...size });
    const range = createCellRange<SheetState>(ctx, {
      key: 'range',
      grid,
      ...size,
      set: (next, details) => change('range', next, details),
    });
    const read = ({ row, col }: GridCell) => ctx.options().cells[row]?.[col] ?? '';
    // Writes pasted rows from the selection's top-left cell, and stops at the sheet's edges.
    const paste = (text: string) => {
      const bounds = range.bounds(ctx.store.get());
      if (!bounds) return;
      const next = ctx.options().cells.map(row => [...row]);
      textToCells(text).forEach((values, r) => {
        const row = next[bounds.top + r];
        values.forEach((value, c) => {
          if (row && bounds.left + c < row.length) row[bounds.left + c] = value;
        });
      });
      ctx.options().onCellsChange?.(next);
    };
    return { grid, range, read, paste };
  },
  slots: {
    root: {
      role: 'grid',
      attrs: () => ({ 'aria-multiselectable': true }),
      on: {
        copy(event, { api, store }) {
          event.clipboardData?.setData('text/plain', api.range.text(store.get(), api.read));
          event.preventDefault();
        },
        paste(event, { api }) {
          event.preventDefault();
          api.paste(event.clipboardData?.getData('text/plain') ?? '');
        },
      },
    },
    cell: {
      role: 'gridcell',
      focus: 'roving',
      props: slotProps<GridCell & { value: string }>({ value: true, row: 'number', col: 'number' }),
      attrs: (state, { api, props }) => ({
        tabIndex: api.grid.tabIndex(state, props),
        ...api.range.cellAttrs(state, props),
      }),
      on: {
        keydown: (event, { api }) => api.range.keydown(event),
        // Tab lands on a cell before any key moves: make it the active one, so copy reads it.
        focus: (_event, { api, props }) => api.grid.focus(props),
        pointerdown: (event, { api, props }) => api.range.pointerdown(event, props),
      },
      bind: (el, { api, props }) => api.range.bind(el, props),
    },
  },
});

const Sheet = createParts(sheet, { root: 'table', cell: 'td' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Selection/createCellRange',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

// Token classes of the DS Table (`components/Table/classes.ts`), with the range drawn from
// `data-selected` and `data-range-edge`, as the RuleTable recipe draws it.
const frame = cn(listPanelClasses, 'w-fit');
const table = 'border-separate border-spacing-0 text-sm';
const headCell = cn(
  'bg-bg-light-primary px-16 py-4 text-start text-xs font-medium text-text-secondary',
  'whitespace-nowrap',
);
const rowHead = cn(
  'border-t border-border-primary-light bg-bg-surface-2 px-16 py-8 text-start font-medium',
  'whitespace-nowrap text-text-primary',
);
const cell = cn(
  'touch-none border border-transparent border-t-border-primary-light select-none',
  'cursor-default bg-bg-surface-2 px-16 py-8 text-end text-text-primary tabular-nums',
  'data-selected:bg-states-brand-active',
  'data-[range-edge~=top]:border-t-border-strong-brand',
  'data-[range-edge~=right]:border-e-border-strong-brand',
  'data-[range-edge~=bottom]:border-b-border-strong-brand',
  'data-[range-edge~=left]:border-s-border-strong-brand',
  focusRingClasses,
  'focus-visible:ring-2 focus-visible:ring-inset',
);
const column = 'flex flex-col items-start gap-8';
const status = 'text-sm text-text-secondary';
const kbd = kbdRecipe();
const toolbar = 'flex flex-wrap gap-8';
const button = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu'];
const APPS = ['Storefront', 'Payments API', 'Admin panel', 'Partner API'];
const BLOCKED = [
  ['120', '98', '143', '87'],
  ['34', '51', '29', '40'],
  ['7', '12', '5', '9'],
  ['61', '45', '70', '52'],
];

// A1 names: the day's letter, then the app's row number.
const cellName = ({ row, col }: GridCell) => `${String.fromCharCode(65 + col)}${row + 1}`;

const describeRange = (range: CellRange | null, cells: string[][]) => {
  if (!range) return 'One cell selected';
  const top = Math.min(range.anchor.row, range.end.row);
  const bottom = Math.max(range.anchor.row, range.end.row);
  const left = Math.min(range.anchor.col, range.end.col);
  const right = Math.max(range.anchor.col, range.end.col);
  let sum = 0;
  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) sum += Number(cells[row]?.[col]) || 0;
  }
  const from = cellName({ row: top, col: left });
  const to = cellName({ row: bottom, col: right });
  return `${from}:${to} · sum ${sum}`;
};

/** Click Storefront's Mon cell and press Shift+Right Arrow twice, then Shift+Down Arrow: a block of 2 rows by 3 columns is outlined and the line below shows its sum. Or drag across the cells. Copy with Control+C (Command+C on a Mac) and paste into a spreadsheet, or click Admin panel's Mon cell and paste with Control+V: the block lands there. */
export const Basic: StoryFn<typeof meta> = () => {
  const [cells, setCells] = useState(BLOCKED);
  const [range, setRange] = useState<CellRange | null>(null);
  const handleRangeChange = (next: CellRange | null) => setRange(next);

  return (
    <div className={column} data-testid='create-cell-range-basic'>
      <div className={frame}>
        <Sheet.Root
          cells={cells}
          onCellsChange={setCells}
          onRangeChange={handleRangeChange}
          aria-label='Blocked requests'
          className={table}
        >
          <thead>
            <tr>
              <th className={headCell}>Application</th>
              {DAYS.map(day => (
                <th key={day} className={cn(headCell, 'text-end')}>
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {APPS.map((app, row) => (
              <tr key={app}>
                <th scope='row' className={rowHead}>
                  {app}
                </th>
                {cells[row]?.map((text, col) => (
                  <Sheet.Cell
                    key={DAYS[col]}
                    value={`${row}:${col}`}
                    row={row}
                    col={col}
                    className={cell}
                  >
                    {text}
                  </Sheet.Cell>
                ))}
              </tr>
            ))}
          </tbody>
        </Sheet.Root>
      </div>
      <output className={status} data-testid='create-cell-range-basic-status'>
        {describeRange(range, cells)}
      </output>
      <p className={status}>
        <kbd className={kbd}>Shift</kbd> with the arrows grows the range,{' '}
        <kbd className={kbd}>Escape</kbd> drops it.
      </p>
    </div>
  );
};

const COLUMN_B: CellRange = { anchor: { row: 0, col: 1 }, end: { row: 3, col: 1 } };
const FIRST_ROWS: CellRange = { anchor: { row: 0, col: 0 }, end: { row: 1, col: 3 } };
const EVERY_CELL: CellRange = { anchor: { row: 0, col: 0 }, end: { row: 3, col: 3 } };

/** Press Tue: the whole column is outlined and the line reads `B1:B4 · sum 206`. Press Storefront and Payments API to take both rows, Everything for all cells, Clear to drop the range. Shift with the arrows still grows it, and the line names the reason, like `list-navigation`. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [range, setRange] = useState<CellRange | null>(null);
  const [reason, setReason] = useState<CellRangeReason | 'button'>('button');
  const handleRangeChange = (next: CellRange | null, details: ChangeDetails<CellRangeReason>) => {
    setRange(next);
    setReason(details.reason);
  };
  const selectTuesday = () => {
    setRange(COLUMN_B);
    setReason('button');
  };
  const selectFirstRows = () => {
    setRange(FIRST_ROWS);
    setReason('button');
  };
  const selectEverything = () => {
    setRange(EVERY_CELL);
    setReason('button');
  };
  const clear = () => {
    setRange(null);
    setReason('button');
  };

  return (
    <div className={column} data-testid='create-cell-range-controlled'>
      <div className={toolbar}>
        <button type='button' className={button} onClick={selectTuesday}>
          Tue
        </button>
        <button type='button' className={button} onClick={selectFirstRows}>
          Storefront and Payments API
        </button>
        <button type='button' className={button} onClick={selectEverything}>
          Everything
        </button>
        <button type='button' className={button} onClick={clear}>
          Clear
        </button>
      </div>
      <div className={frame}>
        <Sheet.Root
          cells={BLOCKED}
          range={range}
          onRangeChange={handleRangeChange}
          aria-label='Blocked requests'
          className={table}
        >
          <thead>
            <tr>
              <th className={headCell}>Application</th>
              {DAYS.map(day => (
                <th key={day} className={cn(headCell, 'text-end')}>
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {APPS.map((app, row) => (
              <tr key={app}>
                <th scope='row' className={rowHead}>
                  {app}
                </th>
                {BLOCKED[row]?.map((text, col) => (
                  <Sheet.Cell
                    key={DAYS[col]}
                    value={`${row}:${col}`}
                    row={row}
                    col={col}
                    className={cell}
                  >
                    {text}
                  </Sheet.Cell>
                ))}
              </tr>
            ))}
          </tbody>
        </Sheet.Root>
      </div>
      <output className={status} data-testid='create-cell-range-controlled-status'>
        {`${describeRange(range, BLOCKED)} · ${reason}`}
      </output>
    </div>
  );
};
