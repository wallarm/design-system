// Pinned to d3-array 3.2.4 / d3-scale 4.0.2 output for the same input, so our axes match recharts'.
import { describe, expect, it } from '@rstest/core';

import { extent, linearScale, niceDomain, niceTicks, tickStep } from './linearScale';

describe('ticks', () => {
  it('steps 1-2-5 as d3 does', () => {
    expect(niceTicks(0, 100, 5)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(niceTicks(3, 1204, 4)).toEqual([200, 400, 600, 800, 1000, 1200]);
    expect(tickStep(0, 1204, 4)).toBe(200);
    expect(tickStep(100, 0, 5)).toBe(-20);
  });

  it('keeps decimals exact', () => {
    expect(niceTicks(0.1, 0.35, 5)).toEqual([0.1, 0.15, 0.2, 0.25, 0.3, 0.35]);
  });

  it('reverses with a reversed domain, and has one tick for an empty one', () => {
    expect(niceTicks(100, 0, 5)).toEqual([100, 80, 60, 40, 20, 0]);
    expect(niceTicks(7, 7)).toEqual([7]);
    expect(niceTicks(0, Number.NaN)).toEqual([]);
  });

  it('rounds a domain out to ticks', () => {
    expect(niceDomain(3, 117)).toEqual([0, 120]);
    expect(niceDomain(3, 1204, 4)).toEqual([0, 1500]);
    expect(niceDomain(-0.03, 0.97)).toEqual([-0.1, 1]);
  });
});

describe('linearScale', () => {
  it('maps and inverts, flipped for a y axis', () => {
    const y = linearScale([0, 100], [200, 0]);
    expect(y(0)).toBe(200);
    expect(y(25)).toBe(150);
    expect(y.invert(150)).toBe(25);
    expect(y.ticks(2)).toEqual([0, 50, 100]);
  });

  it('takes zero in and rounds the ends', () => {
    const y = linearScale([3, 117], [100, 0], { zero: true, nice: true });
    expect(y.domain).toEqual([0, 120]);
    expect(linearScale([40, 60], [0, 1], { zero: true }).domain).toEqual([0, 60]);
  });

  it('clamps, and centers an empty domain', () => {
    expect(linearScale([0, 10], [0, 100], { clamp: true })(20)).toBe(100);
    expect(linearScale([5, 5], [0, 100])(5)).toBe(50);
  });
});

describe('extent', () => {
  it('skips missing values', () => {
    expect(extent([3, null, -2, undefined, Number.NaN, 9])).toEqual([-2, 9]);
    expect(extent([null, undefined])).toBeNull();
  });
});
