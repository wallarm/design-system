import { describe, expect, it } from '@rstest/core';

import { rowsToSeries } from './chartData';
import { chartMove, firstAddress } from './chartNav';

// Three series over five columns; B misses column 2.
const VALUES = [
  [1, 5, 3, 4, 2],
  [2, 1, null, 9, 1],
  [9, 9, 9, 0, 9],
];
const model = rowsToSeries([0, 1, 2, 3, 4], {
  x: i => i,
  series: Object.fromEntries(
    VALUES.map((row, r) => [`s${r}`, { label: `S${r}`, value: (i: number) => row[i] }]),
  ),
});
const ALL = [0, 1, 2];
const grid = { nav: 'grid' } as const;

describe('chartMove', () => {
  it('walks a row, skipping missing values, and clamps at the ends', () => {
    expect(chartMove(model, ALL, { row: 1, column: 1 }, 'ArrowRight', grid)).toEqual({
      row: 1,
      column: 3,
    });
    expect(chartMove(model, ALL, { row: 1, column: 0 }, 'ArrowLeft', grid)).toEqual({
      row: 1,
      column: 0,
    });
    expect(chartMove(model, ALL, { row: 0, column: 2 }, 'End', grid)).toEqual({
      row: 0,
      column: 4,
    });
    expect(chartMove(model, ALL, { row: 0, column: 2 }, 'Home', grid)).toEqual({
      row: 0,
      column: 0,
    });
  });

  it('mirrors Left and Right right to left', () => {
    const rtl = { ...grid, rtl: true };
    expect(chartMove(model, ALL, { row: 0, column: 1 }, 'ArrowLeft', rtl)).toEqual({
      row: 0,
      column: 2,
    });
  });

  it('crosses rows in order, in reverse, or by value', () => {
    const at = { row: 0, column: 2 };
    // Down goes to the next row; B has no value at 2, so its nearest column (1 and 3 tie: 1).
    expect(chartMove(model, ALL, at, 'ArrowDown', grid)).toEqual({ row: 1, column: 1 });
    expect(chartMove(model, ALL, at, 'ArrowUp', grid)).toEqual(at);
    expect(chartMove(model, ALL, at, 'ArrowUp', { ...grid, crossBy: 'reverse' })).toEqual({
      row: 1,
      column: 1,
    });
    // By value at column 3: B 9 > A 4 > C 0, so Up from A is B and Down is C.
    const byValue = { ...grid, crossBy: 'value' } as const;
    expect(chartMove(model, ALL, { row: 0, column: 3 }, 'ArrowUp', byValue)).toEqual({
      row: 1,
      column: 3,
    });
    expect(chartMove(model, ALL, { row: 0, column: 3 }, 'ArrowDown', byValue)).toEqual({
      row: 2,
      column: 3,
    });
  });

  it('crosses only visible rows', () => {
    expect(chartMove(model, [0, 2], { row: 0, column: 2 }, 'ArrowDown', grid)).toEqual({
      row: 2,
      column: 2,
    });
    expect(chartMove(model, [0], { row: 0, column: 2 }, 'ArrowDown', grid)).toEqual({
      row: 0,
      column: 2,
    });
  });

  it('crosses a sparse row at its nearest column by time, and by value falls back to order', () => {
    // Lanes: A at 0 and 10 minutes, B at 3 and 9: from A at 10, Down lands on B at 9.
    const lanes = rowsToSeries(
      [
        { t: new Date(0), a: 1, b: null },
        { t: new Date(3 * 60_000), a: null, b: 1 },
        { t: new Date(9 * 60_000), a: null, b: 1 },
        { t: new Date(10 * 60_000), a: 1, b: null },
      ],
      { x: 't', series: ['a', 'b'] },
    );
    expect(chartMove(lanes, [0, 1], { row: 0, column: 3 }, 'ArrowDown', grid)).toEqual({
      row: 1,
      column: 2,
    });
    const byValue = { ...grid, crossBy: 'value' } as const;
    expect(chartMove(lanes, [0, 1], { row: 0, column: 0 }, 'ArrowUp', byValue)).toEqual({
      row: 0,
      column: 0,
    });
    expect(chartMove(lanes, [0, 1], { row: 0, column: 0 }, 'ArrowDown', byValue)).toEqual({
      row: 1,
      column: 1,
    });
  });

  it('goes to the corners with Ctrl+Home and Ctrl+End, and pages by a tenth', () => {
    expect(chartMove(model, ALL, { row: 1, column: 1 }, 'End', { ...grid, ctrl: true })).toEqual({
      row: 2,
      column: 4,
    });
    expect(chartMove(model, ALL, { row: 1, column: 1 }, 'Home', { ...grid, ctrl: true })).toEqual({
      row: 0,
      column: 0,
    });
    expect(chartMove(model, ALL, { row: 0, column: 0 }, 'PageDown', grid)).toEqual({
      row: 0,
      column: 1,
    });
  });

  it('swaps the arrow pairs for a vertical flow', () => {
    const vertical = { ...grid, flow: 'vertical' } as const;
    expect(chartMove(model, ALL, { row: 0, column: 0 }, 'ArrowDown', vertical)).toEqual({
      row: 0,
      column: 1,
    });
    expect(chartMove(model, ALL, { row: 1, column: 0 }, 'ArrowRight', vertical)).toEqual({
      row: 0,
      column: 0,
    });
  });

  it('walks a list with every arrow, and ignores other keys', () => {
    const list = { nav: 'list' } as const;
    expect(chartMove(model, [0], { row: 0, column: 0 }, 'ArrowDown', list)).toEqual({
      row: 0,
      column: 1,
    });
    expect(chartMove(model, [0], { row: 0, column: 1 }, 'ArrowUp', list)).toEqual({
      row: 0,
      column: 0,
    });
    expect(chartMove(model, [0], { row: 0, column: 1 }, 'a', list)).toBeNull();
  });
});

describe('firstAddress', () => {
  it('is the first value of the first visible row with one', () => {
    expect(firstAddress(model, [1, 0])).toEqual({ row: 1, column: 0 });
    expect(firstAddress(model, [])).toBeNull();
  });
});
