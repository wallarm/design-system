// Pinned to d3-scale 4.0.2 `scaleBand` / `scalePoint` output.
import { describe, expect, it } from '@rstest/core';

import { bandScale, pointScale } from './bandScale';

describe('bandScale', () => {
  it('lays bands out with padding as d3 does', () => {
    const x = bandScale(4, [0, 100], { paddingInner: 0.2, paddingOuter: 0.1 });
    expect([0, 1, 2, 3].map(x)).toEqual([2.5, 27.5, 52.5, 77.5]);
    expect(x.bandwidth).toBe(20);
    expect(x.step).toBe(25);
    expect(x.center(1)).toBe(37.5);
  });

  it('counts from the end of a reversed range', () => {
    const y = bandScale(3, [90, 0]);
    expect([0, 1, 2].map(y)).toEqual([60, 30, 0]);
    expect(y.indexAt(70)).toBe(0);
    expect(y.indexAt(5)).toBe(2);
  });

  it('hit-tests the nearest band, clamped', () => {
    const x = bandScale(4, [0, 100], { paddingInner: 0.2, paddingOuter: 0.1 });
    expect(x.indexAt(30)).toBe(1);
    expect(x.indexAt(-50)).toBe(0);
    expect(x.indexAt(500)).toBe(3);
    expect(bandScale(0, [0, 100]).indexAt(10)).toBe(-1);
  });
});

describe('pointScale', () => {
  it('spreads points edge to edge, one alone in the middle', () => {
    const x = pointScale(5, [0, 400]);
    expect([0, 1, 2, 3, 4].map(x.center)).toEqual([0, 100, 200, 300, 400]);
    expect(x.bandwidth).toBe(0);
    expect(x.indexAt(149)).toBe(1);
    expect(x.indexAt(151)).toBe(2);
    expect(pointScale(1, [0, 400]).center(0)).toBe(200);
  });
});
