// Pinned to d3-shape 3.2.0 `line()` output (d3 rounds to 3 decimals; we don't).
import { describe, expect, it } from '@rstest/core';

import { linePath } from './linePath';

const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

const POINTS = [
  [0, 10],
  [10, 20],
  [20, 5],
  [30, 5],
  [40, 30],
] as const;

describe('linePath', () => {
  it('draws straight segments', () => {
    expect(linePath(POINTS)).toBe('M0,10L10,20L20,5L30,5L40,30');
  });

  it("draws d3's monotoneX curve, flat between equal points", () => {
    const d = linePath(POINTS, { curve: 'monotoneX' });
    const d3 =
      'M0,10C3.333,15,6.667,20,10,20C13.333,20,16.667,5,20,5C23.333,5,26.667,5,30,5C33.333,5,36.667,17.5,40,30';
    expect(d.replace(/[\d.-]+/g, '#')).toBe(d3.replace(/[\d.-]+/g, '#'));
    const ours = numbers(d);
    numbers(d3).forEach((n, i) => {
      expect(ours[i]).toBeCloseTo(n, 2);
    });
  });

  it('breaks at a missing point, and joins across it with connectNulls', () => {
    const points = [[0, 1], null, [2, 3], [4, 5]] as const;
    expect(linePath(points)).toBe('M0,1ZM2,3L4,5');
    expect(linePath(points, { connectNulls: true })).toBe('M0,1L2,3L4,5');
    expect(linePath([null, [0, Number.NaN]])).toBe('');
  });
});
