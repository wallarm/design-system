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
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

export interface RuleTableOptions {
  /** Each row's cells, as text. */
  rows: string[][];
  /** The selected cells, or `null` for the active cell alone. */
  onRangeChange?: (range: CellRange | null, details: ChangeDetails<CellRangeReason>) => void;
}

export interface RuleTableState {
  active: GridCell | null;
  range: CellRange | null;
}

/** A grid with one tab stop whose cells are selected and copied as in a spreadsheet. */
export const ruleTable = definePrimitive({
  name: 'rule-table',
  controlled: ['range'],
  options: { rows: 'value' },
  state: (_options: RuleTableOptions): RuleTableState => ({ active: null, range: null }),
  api: ctx => {
    const change = createChange(ctx);
    const size = {
      rows: () => ctx.options().rows.length,
      cols: () => ctx.options().rows[0]?.length ?? 0,
    };
    const grid = createGridFocus<RuleTableState>(ctx, { key: 'active', ...size });
    const range = createCellRange<RuleTableState>(ctx, {
      key: 'range',
      grid,
      ...size,
      set: (next, details) => change('range', next, details),
    });
    const text = () =>
      range.text(ctx.store.get(), ({ row, col }) => ctx.options().rows[row]?.[col] ?? '');
    return { grid, range, text };
  },
  agent: { actions: { setRange: (api, range: CellRange | null) => api.range.select(range) } },
  slots: {
    root: {
      role: 'grid',
      attrs: () => ({ 'aria-multiselectable': true }),
      on: {
        copy(event, { api }) {
          event.clipboardData?.setData('text/plain', api.text());
          event.preventDefault();
        },
      },
    },
    head: {},
    // `col` keys the header's test id, as `row` and `col` key a cell's.
    columnHeader: { role: 'columnheader', props: slotProps<{ col: number }>({ col: 'number' }) },
    // `index` keys the row's test id; a row's cells take theirs from `row` and `col`.
    row: { role: 'row', props: slotProps<{ index: number }>({ index: 'number' }) },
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

export const RuleTableParts = createParts(ruleTable, {
  root: 'table',
  head: 'thead',
  columnHeader: 'th',
  row: 'tr',
  cell: 'td',
});
