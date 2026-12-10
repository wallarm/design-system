// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Selecting a rectangle of cells: UI SDK's `createCellRange` cases.
import { afterEach, describe, expect, rs, test } from '@rstest/core';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { createGridFocus, type GridCell } from '../focus-and-keys/gridFocus';
import { setAnnouncer } from '../platform/announce';
import { type CellRange, cellsToText, createCellRange, textToCells } from './cellRange';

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

const pointer = (type: string, clientX: number, clientY: number) =>
  new PointerEvent(type, {
    clientX,
    clientY,
    button: 0,
    isPrimary: true,
    bubbles: true,
    cancelable: true,
  });

// An element at a fixed place, as jsdom has no layout.
function box(
  left: number,
  top: number,
  width: number,
  height: number,
  parent: Element = document.body,
) {
  const el = document.createElement('div');
  el.getBoundingClientRect = () =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
    }) as DOMRect;
  parent.append(el);
  return el;
}

describe('createCellRange', () => {
  type SheetState = { active: GridCell | null; range: CellRange | null };
  const sheet = definePrimitive({
    name: 'sheet',
    state: (_options: {}): SheetState => ({ active: null, range: null }),
    api: context => {
      const grid = createGridFocus<SheetState>(context, {
        key: 'active',
        rows: () => 5,
        cols: () => 4,
      });
      const set = rs.fn((range: CellRange | null, _details: object) => {
        context.store.set({ range });
        return true;
      });
      const range = createCellRange<SheetState>(context, {
        key: 'range',
        grid,
        rows: () => 5,
        cols: () => 4,
        set,
      });
      return { grid, range, set };
    },
    slots: { cell: { props: slotProps<GridCell>({ row: 'number', col: 'number' }) } },
  });
  const mount = () => {
    const instance = sheet.create({}, 's');
    cleanups.push(() => instance.disconnect());
    instance.api.grid.focus({ row: 1, col: 1 });
    return instance;
  };
  const bounds = (instance: ReturnType<typeof mount>) =>
    instance.api.range.bounds(instance.store.get());

  test('Shift with the arrows grows the range from the active cell, which keeps focus', () => {
    const instance = mount();
    const { range, grid } = instance.api;
    expect(bounds(instance)).toEqual({ top: 1, left: 1, bottom: 1, right: 1 });
    range.keydown(key('ArrowRight', { shiftKey: true }));
    range.keydown(key('ArrowDown', { shiftKey: true }));
    expect(bounds(instance)).toEqual({ top: 1, left: 1, bottom: 2, right: 2 });
    // Back past the anchor flips the range around it.
    range.keydown(key('ArrowLeft', { shiftKey: true }));
    range.keydown(key('ArrowLeft', { shiftKey: true }));
    expect(bounds(instance)).toEqual({ top: 1, left: 0, bottom: 2, right: 1 });
    expect(grid.active()).toEqual({ row: 1, col: 1 });
    // Control goes to the grid's edge.
    range.keydown(key('ArrowDown', { shiftKey: true, ctrlKey: true }));
    expect(bounds(instance)).toEqual({ top: 1, left: 0, bottom: 4, right: 1 });
    expect(instance.api.set.mock.calls[0]?.[1]).toMatchObject({
      reason: 'list-navigation',
    });
  });

  test('an arrow alone moves the active cell and drops the range, and Escape drops it too', () => {
    const instance = mount();
    const { range, grid } = instance.api;
    range.keydown(key('ArrowRight', { shiftKey: true }));
    expect(range.keydown(key('ArrowDown'))).toBe(true);
    expect(grid.active()).toEqual({ row: 2, col: 1 });
    expect(instance.store.get().range).toBeNull();
    range.keydown(key('ArrowRight', { shiftKey: true }));
    range.keydown(key('Escape'));
    expect(bounds(instance)).toEqual({ top: 2, left: 1, bottom: 2, right: 1 });
    // Escape with nothing to drop is left to whatever else handles it.
    const pressed = key('Escape');
    expect(range.keydown(pressed)).toBe(false);
    expect(pressed.defaultPrevented).toBe(false);
  });

  test('Space with Shift takes rows, with Control columns, and Control+A every cell', () => {
    const instance = mount();
    const { range } = instance.api;
    range.keydown(key('ArrowDown', { shiftKey: true }));
    range.keydown(key(' ', { shiftKey: true }));
    expect(bounds(instance)).toEqual({ top: 1, left: 0, bottom: 2, right: 3 });
    range.keydown(key('Escape'));
    range.keydown(key(' ', { ctrlKey: true }));
    expect(bounds(instance)).toEqual({ top: 0, left: 1, bottom: 4, right: 1 });
    range.keydown(key('a', { metaKey: true }));
    expect(bounds(instance)).toEqual({ top: 0, left: 0, bottom: 4, right: 3 });
    expect(instance.api.grid.active()).toEqual({ row: 1, col: 1 });
  });

  test('Control+A announces every cell when the range is controlled', () => {
    const controlled = definePrimitive({
      name: 'sheet',
      state: (_options: {}): SheetState => ({ active: null, range: null }),
      api: context => {
        const grid = createGridFocus<SheetState>(context, {
          key: 'active',
          rows: () => 5,
          cols: () => 4,
        });
        const range = createCellRange<SheetState>(context, {
          key: 'range',
          grid,
          rows: () => 5,
          cols: () => 4,
          set: () => true,
        });
        return { grid, range };
      },
      slots: {},
    });
    const instance = controlled.create({}, 's');
    const heard: string[] = [];
    setAnnouncer(text => heard.push(text));
    cleanups.push(
      () => instance.disconnect(),
      () => setAnnouncer(undefined),
    );
    instance.api.grid.focus({ row: 1, col: 1 });
    instance.api.range.keydown(key('a', { ctrlKey: true }));
    expect(heard).toEqual(['5 rows by 4 columns selected']);
  });

  test("cells say whether they're selected and which sides of the range they sit on", () => {
    const instance = mount();
    const { range } = instance.api;
    // The active cell alone isn't a range.
    expect(range.cellAttrs(instance.store.get(), { row: 1, col: 1 })).toEqual({
      'aria-selected': 'false',
    });
    range.select({ anchor: { row: 1, col: 1 }, end: { row: 3, col: 2 } });
    expect(range.cellAttrs(instance.store.get(), { row: 1, col: 1 })).toEqual({
      'aria-selected': 'true',
      'data-selected': '',
      'data-range-edge': 'top left',
    });
    expect(range.cellAttrs(instance.store.get(), { row: 2, col: 2 })['data-range-edge']).toBe(
      'right',
    );
    expect(range.cellAttrs(instance.store.get(), { row: 2, col: 1 })['data-range-edge']).toBe(
      'left',
    );
    expect(range.cellAttrs(instance.store.get(), { row: 0, col: 1 })).toEqual({
      'aria-selected': 'false',
    });
    // Ranges past the grid are kept inside it.
    range.select({ anchor: { row: -2, col: 1 }, end: { row: 9, col: 9 } });
    expect(bounds(instance)).toEqual({ top: 0, left: 1, bottom: 4, right: 3 });
  });

  test('a drag paints the range to the cell under the pointer, and Shift with a press stretches it', () => {
    const instance = mount();
    const { range, set } = instance.api;
    const cells = new Map<string, HTMLElement>();
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 4; col++) {
        const el = box(col * 50, row * 20, 50, 20);
        cells.set(`${row}:${col}`, el);
        cleanups.push(range.bind(el, { row, col }));
      }
    }
    const under = rs.fn((x: number, y: number) => {
      const el = cells.get(`${Math.floor(y / 20)}:${Math.floor(x / 50)}`);
      return el ? [el] : [];
    });
    document.elementsFromPoint = under;
    const start = cells.get('0:0')!;
    const down = pointer('pointerdown', 10, 10);
    start.dispatchEvent(down);
    Object.defineProperty(down, 'currentTarget', { value: start });
    range.pointerdown(down, { row: 0, col: 0 });
    expect(instance.api.grid.active()).toEqual({ row: 0, col: 0 });
    document.dispatchEvent(pointer('pointermove', 120, 50));
    document.dispatchEvent(pointer('pointerup', 120, 50));
    expect(bounds(instance)).toEqual({ top: 0, left: 0, bottom: 2, right: 2 });
    expect(set.mock.calls.at(-1)![1]).toMatchObject({ reason: 'drag' });

    const shift = new PointerEvent('pointerdown', {
      button: 0,
      shiftKey: true,
      cancelable: true,
    });
    range.pointerdown(shift, { row: 4, col: 1 });
    expect(bounds(instance)).toEqual({ top: 0, left: 0, bottom: 4, right: 1 });
    expect(instance.api.grid.active()).toEqual({ row: 0, col: 0 });
  });

  test("a drag paints from a press inside a cell, when the event's currentTarget is the document", () => {
    const instance = mount();
    const { range } = instance.api;
    const cells = new Map<string, HTMLElement>();
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 4; col++) {
        const el = box(col * 50, row * 20, 50, 20);
        cells.set(`${row}:${col}`, el);
        cleanups.push(range.bind(el, { row, col }));
      }
    }
    document.elementsFromPoint = (x: number, y: number) => {
      const el = cells.get(`${Math.floor(y / 20)}:${Math.floor(x / 50)}`);
      return el ? [el] : [];
    };
    const label = document.createElement('span');
    cells.get('0:0')!.append(label);
    const down = pointer('pointerdown', 10, 10);
    label.dispatchEvent(down);
    Object.defineProperty(down, 'currentTarget', { value: document });
    range.pointerdown(down, { row: 0, col: 0 });
    document.dispatchEvent(pointer('pointermove', 120, 50));
    document.dispatchEvent(pointer('pointerup', 120, 50));
    expect(bounds(instance)).toEqual({ top: 0, left: 0, bottom: 2, right: 2 });
  });

  test('a range reads as tab-separated text, which reads back as cells', () => {
    const instance = mount();
    const { range } = instance.api;
    range.select({ anchor: { row: 0, col: 0 }, end: { row: 1, col: 1 } });
    const text = range.text(instance.store.get(), ({ row, col }) =>
      row === 1 && col === 1 ? 'a "b"\tc' : `${row}${col}`,
    );
    expect(text).toBe('00\t01\n10\t"a ""b""\tc"');
    expect(textToCells(text)).toEqual([
      ['00', '01'],
      ['10', 'a "b"\tc'],
    ]);
    // Spreadsheets end a copy with a newline, and Windows with a return too.
    expect(textToCells('1\t2\r\n3\t4\r\n')).toEqual([
      ['1', '2'],
      ['3', '4'],
    ]);
    expect(cellsToText([['one']])).toBe('one');
    // Ours: a column that ends in an empty cell keeps it.
    expect(textToCells(cellsToText([['one'], ['']]))).toEqual([['one'], ['']]);
  });

  test('cells copied from Excel come back as they were', () => {
    expect(textToCells('10.0.0.1\t"say ""hi"""\r\n\tblock\r\n')).toEqual([
      ['10.0.0.1', 'say "hi"'],
      ['', 'block'],
    ]);
  });
});
