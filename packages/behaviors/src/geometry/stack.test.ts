// Pinned to d3-shape 3.2.0 `stack().offset(stackOffsetDiverging)`.
import { describe, expect, it } from '@rstest/core';

import { stack } from './stack';

const DATA = [
  [3, -1],
  [-2, 4],
];
const value = (row: number, column: number) => DATA[row]?.[column] ?? null;

describe('stack', () => {
  it('diverges from zero as d3 does', () => {
    const s = stack(2, 2, value, { offset: 'diverging' });
    expect([s.lo(0, 0), s.hi(0, 0), s.lo(0, 1), s.hi(0, 1)]).toEqual([0, 3, -1, 0]);
    expect([s.lo(1, 0), s.hi(1, 0), s.lo(1, 1), s.hi(1, 1)]).toEqual([-2, 0, 0, 4]);
    expect([s.min, s.max]).toEqual([-2, 4]);
  });

  it('puts a zero at [0, 0] when diverging, as d3 does', () => {
    const s = stack(3, 1, row => [2, 0, 1][row] ?? null, { offset: 'diverging' });
    expect([s.lo(1, 0), s.hi(1, 0)]).toEqual([0, 0]);
    expect([s.lo(2, 0), s.hi(2, 0)]).toEqual([2, 3]);
  });

  it('stacks only the visible rows, in their order', () => {
    const s = stack(3, 1, row => [1, 2, 4][row] ?? null, { rows: [2, 0] });
    expect([s.lo(2, 0), s.hi(2, 0), s.lo(0, 0), s.hi(0, 0)]).toEqual([0, 4, 4, 5]);
    expect(s.hi(1, 0)).toBeNaN();
    expect(s.max).toBe(5);
  });

  it('leaves a missing value an empty segment', () => {
    const s = stack(2, 1, row => (row === 0 ? null : 2));
    expect([s.lo(0, 0), s.hi(0, 0), s.lo(1, 0), s.hi(1, 0)]).toEqual([0, 0, 0, 2]);
  });
});
