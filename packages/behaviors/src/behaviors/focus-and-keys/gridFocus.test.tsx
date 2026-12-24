// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Moving through a grid of cells: UI SDK's `createGridFocus` cases, then a keyed cell that moves,
// rendered by React.
import { afterEach, describe, expect, rs, test } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';

import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { createParts } from '../../react/createParts';
import { createGridFocus, type GridCell } from './gridFocus';

let cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.forEach(cleanup => cleanup());
  cleanups = [];
  document.body.innerHTML = '';
});

const key = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', {
    key,
    cancelable: true,
    bubbles: true,
    ...init,
  });

describe('createGridFocus', () => {
  type GridState = { active: GridCell | null };
  const grid = definePrimitive({
    name: 'grid',
    options: { disabled: 'value' },
    state: (_options: { disabled?: (cell: GridCell) => boolean }): GridState => ({ active: null }),
    api: context => {
      const reveal = rs.fn();
      const moves: { cell: GridCell; shift: boolean }[] = [];
      const focus = createGridFocus<GridState>(context, {
        key: 'active',
        rows: () => 100,
        cols: () => 4,
        pageSize: () => 10,
        disabled: cell => context.options().disabled?.(cell) ?? false,
        reveal,
        onMove: (cell, { shift }) => moves.push({ cell, shift }),
      });
      return { focus, reveal, moves };
    },
    slots: { cell: { props: slotProps<GridCell>({ row: 'number', col: 'number' }) } },
  });

  test('the first cell has the tab stop, then arrows, Home, End and pages move it', () => {
    const instance = grid.create({}, 'g');
    cleanups.push(() => instance.disconnect());
    const { focus } = instance.api;
    expect(focus.tabIndex(instance.store.get(), { row: 0, col: 0 })).toBe(0);
    expect(focus.tabIndex(instance.store.get(), { row: 0, col: 1 })).toBe(-1);
    focus.keydown(key('ArrowRight'));
    expect(instance.store.get().active).toEqual({ row: 0, col: 1 });
    focus.keydown(key('End'));
    expect(instance.store.get().active).toEqual({ row: 0, col: 3 });
    focus.keydown(key('PageDown'));
    expect(instance.store.get().active).toEqual({ row: 10, col: 3 });
    focus.keydown(key('End', { ctrlKey: true }));
    expect(instance.store.get().active).toEqual({ row: 99, col: 3 });
    focus.keydown(key('Home', { ctrlKey: true }));
    expect(instance.store.get().active).toEqual({ row: 0, col: 0 });
    focus.keydown(key('ArrowUp'));
    expect(instance.store.get().active).toEqual({ row: 0, col: 0 });
  });

  test('Command on a Mac is Control, for Home and End', () => {
    const instance = grid.create({}, 'g');
    cleanups.push(() => instance.disconnect());
    const { focus } = instance.api;
    focus.focus({ row: 5, col: 2 });
    expect(focus.keydown(key('End', { metaKey: true }))).toBe(true);
    expect(instance.store.get().active).toEqual({ row: 99, col: 3 });
    expect(focus.keydown(key('Home', { metaKey: true }))).toBe(true);
    expect(instance.store.get().active).toEqual({ row: 0, col: 0 });
  });

  test("before the grid is entered, the first cell that isn't disabled has the tab stop and keys start there", () => {
    const instance = grid.create({ disabled: cell => cell.row === 0 && cell.col === 0 }, 'g');
    cleanups.push(() => instance.disconnect());
    const { focus } = instance.api;
    expect(focus.tabIndex(instance.store.get(), { row: 0, col: 0 })).toBe(-1);
    expect(focus.tabIndex(instance.store.get(), { row: 0, col: 1 })).toBe(0);
    expect(focus.keydown(key('ArrowLeft'))).toBe(true);
    expect(instance.store.get().active).toEqual({ row: 0, col: 1 });
    const fresh = grid.create({ disabled: cell => cell.row === 0 && cell.col === 0 }, 'h');
    cleanups.push(() => fresh.disconnect());
    expect(fresh.api.focus.keydown(key('ArrowRight'))).toBe(true);
    expect(fresh.store.get().active).toEqual({ row: 0, col: 2 });
  });

  test('a first row of disabled cells passes the tab stop to the next row, and follows new options', () => {
    const instance = grid.create({ disabled: cell => cell.row === 0 }, 'g');
    cleanups.push(() => instance.disconnect());
    const { focus } = instance.api;
    expect(focus.tabIndex(instance.store.get(), { row: 0, col: 0 })).toBe(-1);
    expect(focus.tabIndex(instance.store.get(), { row: 1, col: 0 })).toBe(0);
    instance.setOptions({
      disabled: cell => cell.row < 2 && cell.col < 3,
    });
    expect(focus.tabIndex(instance.store.get(), { row: 1, col: 0 })).toBe(-1);
    expect(focus.tabIndex(instance.store.get(), { row: 0, col: 3 })).toBe(0);
    expect(focus.keydown(key('ArrowDown'))).toBe(true);
    expect(instance.store.get().active).toEqual({ row: 1, col: 3 });
  });

  test('the tab stop is found once for all the cells, not once per cell', () => {
    const disabled = rs.fn((cell: GridCell) => cell.row < 50);
    const instance = grid.create({ disabled }, 'g');
    cleanups.push(() => instance.disconnect());
    const stops: string[] = [];
    for (let row = 0; row < 100; row++) {
      for (let col = 0; col < 4; col++) {
        if (instance.api.focus.tabIndex(instance.store.get(), { row, col }) === 0) {
          stops.push(`${row}:${col}`);
        }
      }
    }
    expect(stops).toEqual(['50:0']);
    expect(disabled.mock.calls.length).toBeLessThanOrEqual(400);
  });

  test('skips disabled cells, reveals the target and reports Shift', () => {
    const instance = grid.create({ disabled: cell => cell.row === 1 }, 'g');
    cleanups.push(() => instance.disconnect());
    const { focus, reveal, moves } = instance.api;
    focus.focus({ row: 0, col: 2 });
    focus.keydown(key('ArrowDown', { shiftKey: true }));
    expect(instance.store.get().active).toEqual({ row: 2, col: 2 });
    expect(reveal).toHaveBeenLastCalledWith({ row: 2, col: 2 });
    expect(moves.at(-1)).toEqual({ cell: { row: 2, col: 2 }, shift: true });
  });

  test('focus lands on a cell that binds after it was moved to', async () => {
    const instance = grid.create({}, 'g');
    cleanups.push(() => instance.disconnect());
    instance.api.focus.focus({ row: 50, col: 1 });
    const el = document.createElement('div');
    el.tabIndex = -1;
    document.body.append(el);
    cleanups.push(instance.api.focus.bind(el, { row: 50, col: 1 }));
    await Promise.resolve();
    expect(document.activeElement).toBe(el);
  });
});

// UI SDK 551f0d46 (grid-focus-wait.test.ts): a virtualized grid's move to a row that isn't
// rendered yet waits for it only while focus stays put.
describe('a move that waits for its row', () => {
  type WaitState = { active: GridCell | null };
  const waitGrid = definePrimitive({
    name: 'wait-grid',
    state: (_options: object): WaitState => ({ active: null }),
    api: context => ({
      focus: createGridFocus<WaitState>(context, { key: 'active', rows: () => 100, cols: () => 1 }),
    }),
    slots: { cell: {} },
  });
  const settle = () => new Promise(resolve => setTimeout(resolve));

  function setup() {
    const instance = waitGrid.create({}, 'w');
    instance.connect();
    cleanups.push(() => instance.disconnect());
    const { focus } = instance.api;
    const cell = (row: number) => {
      const el = document.body.appendChild(document.createElement('div'));
      el.tabIndex = -1;
      cleanups.push(focus.bind(el, { row, col: 0 }));
      return el;
    };
    return { focus, cell, destroy: () => instance.disconnect() };
  }

  test('a row that renders later takes focus while focus stays where the move left it', async () => {
    const { focus, cell } = setup();
    cell(4).focus();
    focus.focus({ row: 9, col: 0 });
    const row = cell(9);
    await settle();
    expect(document.activeElement).toBe(row);
  });

  test('focus going elsewhere before the row renders gives the move up', async () => {
    const { focus, cell } = setup();
    const search = document.body.appendChild(document.createElement('input'));
    cell(4).focus();
    focus.focus({ row: 9, col: 0 });
    search.focus();
    cell(9);
    await settle();
    expect(document.activeElement).toBe(search);
  });

  test.each([
    ['a press', () => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))],
    [
      'a key',
      () =>
        document.body.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }),
        ),
    ],
  ])('%s on the page before the row renders gives the move up', async (_, pressPage) => {
    const { focus, cell } = setup();
    const row = cell(4);
    row.focus();
    focus.focus({ row: 9, col: 0 });
    row.remove();
    pressPage();
    cell(9);
    await settle();
    expect(document.activeElement).toBe(document.body);
  });

  test('a newer move to a rendered row gives the waiting one up', async () => {
    const { focus, cell } = setup();
    cell(4).focus();
    const near = cell(5);
    focus.focus({ row: 9, col: 0 });
    focus.focus({ row: 5, col: 0 });
    cell(9);
    await settle();
    expect(document.activeElement).toBe(near);
  });

  test('a move given up puts the tab stop back on the cell it left', async () => {
    const { focus, cell } = setup();
    const search = document.body.appendChild(document.createElement('input'));
    cell(4);
    focus.focus({ row: 4, col: 0 });
    focus.focus({ row: 9, col: 0 });
    search.focus();
    expect(focus.active()).toEqual({ row: 4, col: 0 });
    cell(9);
    await settle();
    expect(document.activeElement).toBe(search);
  });

  test('arrows pressed while a row waits keep moving past it', () => {
    const { focus, cell } = setup();
    const row = cell(4);
    row.addEventListener('keydown', event => focus.keydown(event));
    focus.focus({ row: 4, col: 0 });
    focus.focus({ row: 5, col: 0 });
    row.dispatchEvent(key('ArrowDown'));
    expect(focus.active()).toEqual({ row: 6, col: 0 });
  });

  test('a grid disconnected while a move waits stops listening and leaves focus alone', async () => {
    const { focus, cell, destroy } = setup();
    const row = cell(4);
    row.focus();
    const removed = rs.spyOn(document, 'removeEventListener');
    focus.focus({ row: 9, col: 0 });
    destroy();
    expect(removed).toHaveBeenCalledWith('focusin', expect.any(Function), true);
    removed.mockRestore();
    cell(9);
    await settle();
    expect(document.activeElement).toBe(row);
  });
});

// A 3-column grid of `count` cells, with the cells before `start` and from `count` on disabled.
function press(key: string, from: GridCell, count: number, start = 0) {
  type State = { active: GridCell | null };
  let state: State = { active: from };
  const context = {
    store: {
      get: () => state,
      set: (patch: Partial<State>) => {
        state = { ...state, ...patch };
      },
      subscribe: () => () => undefined,
    },
    options: () => ({}),
    parts: () => [],
  };
  const grid = createGridFocus<State>(context, {
    key: 'active',
    rows: () => Math.ceil(count / 3),
    cols: () => 3,
    disabled: ({ row, col }) => row * 3 + col < start || row * 3 + col >= count,
  });
  grid.keydown(new KeyboardEvent('keydown', { key, ctrlKey: true }));
  return state.active;
}

test("Control+End reaches the last cell when the last row isn't full", () => {
  expect(press('End', { row: 0, col: 0 }, 13)).toEqual({ row: 4, col: 0 });
});

test('Control+Home reaches the first cell when the first row starts late', () => {
  expect(press('Home', { row: 3, col: 2 }, 12, 2)).toEqual({ row: 0, col: 2 });
});

test('Control+Home and Control+End still reach the corners of a full grid', () => {
  expect(press('Home', { row: 2, col: 1 }, 9)).toEqual({ row: 0, col: 0 });
  expect(press('End', { row: 0, col: 1 }, 9)).toEqual({ row: 2, col: 2 });
});

describe('a cell that moves', () => {
  const sortedGrid = definePrimitive({
    name: 'sorted-grid',
    options: { rows: 'number' },
    state: (_options: { rows?: number }): { active: GridCell | null } => ({ active: null }),
    api: context => ({
      grid: createGridFocus<{ active: GridCell | null }>(context, {
        key: 'active',
        rows: () => context.options().rows ?? 0,
        cols: () => 1,
      }),
    }),
    slots: {
      root: { role: 'grid' },
      cell: {
        props: slotProps<GridCell & { value: string }>({
          value: true,
          row: 'number',
          col: 'number',
        }),
        role: 'gridcell',
        focus: 'roving',
        attrs: (state, { props, api }) => ({ tabIndex: api.grid.tabIndex(state, props) }),
        on: {
          keydown: (event, { api }) => api.grid.keydown(event),
          pointerdown: (event, { api, props }) =>
            api.grid.focus(props, { reason: 'item-press', event }),
        },
        bind: (el, { api, props }) => api.grid.bind(el, props),
      },
    },
  });
  const Parts = createParts(sortedGrid, { root: 'div', cell: 'div' });
  const sorted = (order: string[]) => (
    <Parts.Root rows={order.length} data-testid='grid'>
      {order.map((id, row) => (
        <Parts.Cell key={id} value={id} row={row} col={0} data-testid={id}>
          {id}
        </Parts.Cell>
      ))}
    </Parts.Root>
  );

  test('a cell moved to another row is reached there by the arrow keys', () => {
    const { rerender } = render(sorted(['a', 'b', 'c']));
    const cell = (id: string) => screen.getByTestId(id);
    expect([cell('a').tabIndex, cell('b').tabIndex]).toEqual([0, -1]);
    fireEvent.pointerDown(cell('a'));
    fireEvent.keyDown(cell('a'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cell('b'));

    // Sorted descending: the same parts and elements, at new rows.
    rerender(sorted(['c', 'b', 'a']));
    fireEvent.pointerDown(cell('c'));
    expect(document.activeElement).toBe(cell('c'));
    fireEvent.keyDown(cell('c'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cell('b'));
    fireEvent.keyDown(cell('b'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cell('a'));
  });

  // Ours: a cell joined at a place of its own, like one under a header row, while its props hold
  // its data's row and column. A move of its props still moves it by as much.
  test('a cell bound at another place than its props say stays where it was bound', () => {
    const Headed = createParts(
      definePrimitive({
        name: 'headed-grid',
        state: (_options: object): { active: GridCell | null } => ({ active: null }),
        api: context => ({
          grid: createGridFocus<{ active: GridCell | null }>(context, {
            key: 'active',
            rows: () => 4,
            cols: () => 1,
          }),
        }),
        slots: {
          root: { role: 'grid' },
          cell: {
            props: slotProps<GridCell & { value: string }>({
              value: true,
              row: 'number',
              col: 'number',
            }),
            role: 'gridcell',
            focus: 'roving',
            attrs: () => ({ tabIndex: -1 }),
            on: { keydown: (event, { api }) => api.grid.keydown(event) },
            bind: (el, { api, props }) => api.grid.bind(el, { row: props.row + 1, col: props.col }),
          },
        },
      }),
      { root: 'div', cell: 'div' },
    );
    const headed = (order: string[]) => (
      <Headed.Root>
        <Headed.Cell value='head' row={-1} col={0} data-testid='head'>
          Head
        </Headed.Cell>
        {order.map((id, row) => (
          <Headed.Cell key={id} value={id} row={row} col={0} data-testid={id}>
            {id}
          </Headed.Cell>
        ))}
      </Headed.Root>
    );
    const { rerender } = render(headed(['a', 'b', 'c']));
    const cell = (id: string) => screen.getByTestId(id);
    cell('head').focus();
    fireEvent.keyDown(cell('head'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cell('a'));
    fireEvent.keyDown(cell('a'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cell('b'));

    rerender(headed(['c', 'b', 'a']));
    fireEvent.keyDown(cell('b'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(cell('c'));
  });

  test('when two elements claim one cell, the newest bind wins', () => {
    const instance = sortedGrid.create({ rows: 3 }, 'g');
    const join = () => {
      const el = document.createElement('div');
      el.tabIndex = -1;
      document.body.append(el);
      return el;
    };
    const [a, b] = [join(), join()];
    const cell = { row: 1, col: 0 };
    instance.api.grid.bind(a, cell);
    instance.api.grid.bind(b, cell);
    instance.api.grid.bind(a, cell);
    instance.api.grid.focus(cell);
    expect(document.activeElement).toBe(a);
  });

  test('the tab stop is found once while React renders every cell', () => {
    const disabled = rs.fn((cell: GridCell) => cell.row < 50);
    const Grid = createParts(
      definePrimitive({
        name: 'long-grid',
        state: (_options: object): { active: GridCell | null } => ({ active: null }),
        api: context => ({
          grid: createGridFocus<{ active: GridCell | null }>(context, {
            key: 'active',
            rows: () => 100,
            cols: () => 1,
            disabled,
          }),
        }),
        slots: {
          root: {},
          cell: {
            props: slotProps<GridCell>({ row: 'number', col: 'number' }),
            attrs: (state, { props, api }) => ({ tabIndex: api.grid.tabIndex(state, props) }),
          },
        },
      }),
      { root: 'div', cell: 'div' },
    );
    render(
      <Grid.Root>
        {Array.from({ length: 100 }, (_, row) => (
          <Grid.Cell key={row} row={row} col={0} />
        ))}
      </Grid.Root>,
    );
    expect(disabled.mock.calls.length).toBeLessThan(400);
  });
});
