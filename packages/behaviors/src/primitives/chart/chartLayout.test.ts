import { describe, expect, it } from '@rstest/core';
import { bucketByTime, rowsToMatrix, rowsToSeries } from '../../collections/chartData';
import { cartesianLayout, matrixLayout } from './chartLayout';

const hourLabel = (h: string | number | Date) => `${String(h).padStart(2, '0')}:00`;
const HOURLY = rowsToSeries(
  Array.from({ length: 24 }, (_, hour) => ({ hour, a: hour === 14 ? 300 : 100, b: 20 })),
  { x: 'hour', formatX: hourLabel, series: ['a', 'b'] },
);
const SIZE = { width: 400, height: 240 };

describe('cartesianLayout', () => {
  it('pins the gutters, the y ticks and the thinned x ticks (400 × 240, 24 hours, max 300)', () => {
    const g = cartesianLayout(HOURLY, SIZE, [0, 1]);
    expect(g.plot).toEqual({ x: 26, y: 6, width: 366, height: 214 });
    expect(g.yTicks.map(t => t.label)).toEqual(['0', '100', '200', '300']);
    expect(g.xTicks.slice(0, 3).map(t => t.value)).toEqual([0, 3, 6]);
    expect(g.xTicks[1]?.label).toBe('03:00');
    expect(g.x.bandwidth).toBeCloseTo((366 / 23.7) * 0.7, 6);
  });

  it('keeps every y label inside the svg: the top one no longer runs into the legend', () => {
    const g = cartesianLayout(HOURLY, SIZE, [0, 1]);
    for (const tick of g.yTicks) {
      expect(tick.offset).toBeGreaterThanOrEqual(5);
      expect(tick.offset).toBeLessThanOrEqual(235);
    }
  });

  it('rescales on the visible rows', () => {
    const g = cartesianLayout(HOURLY, SIZE, [1]);
    expect(g.y.domain).toEqual([0, 20]);
  });

  it('points sit on the value, boxes rise from 0; the pointer picks the nearest row', () => {
    const g = cartesianLayout(HOURLY, SIZE, [0, 1]);
    const at = g.point({ row: 0, column: 14 });
    expect(at).toEqual({ x: g.x(14), y: 6, y0: 220 });
    expect(g.box({ row: 1, column: 0 })).toMatchObject({ y: g.y(20), height: 220 - g.y(20) });
    expect(g.pick(g.x(14), 10)).toEqual({ row: 0, column: 14 });
    expect(g.pick(g.x(14) + 2, 215)).toEqual({ row: 1, column: 14 });
    expect(cartesianLayout(HOURLY, SIZE, [1]).point({ row: 0, column: 0 })).toBeNull();
  });

  it('stacks, diverging when a value is negative, and picks only a segment under the pointer', () => {
    const model = rowsToSeries(
      [
        { d: 'Mon', p: 2, q: 3 },
        { d: 'Tue', p: -1, q: 1 },
      ],
      { x: 'd', series: ['p', 'q'] },
    );
    const g = cartesianLayout(model, SIZE, [0, 1], { stacked: true, margin: 0 });
    expect(g.stack?.min).toBe(-1);
    const q = g.box({ row: 1, column: 0 });
    expect(q && [g.y.invert(q.y), g.y.invert(q.y + q.height)]).toEqual([5, 2]);
    expect(g.locate({ row: 1, column: 0 })).toEqual(q);
    expect(g.pick(g.x(0), (q?.y ?? 0) + 1)).toEqual({ row: 1, column: 0 });
    expect(g.pick(g.x(0) + 200, (q?.y ?? 0) + 1)).toBeNull();
  });

  it('puts time x on a time scale with room for the first and the last bar', () => {
    const at = (m: number) => new Date(Date.UTC(2026, 2, 8, 9, m));
    const model = bucketByTime([at(0), at(5), at(16)], {
      at: d => d,
      every: '5 minutes',
      utc: true,
    });
    const g = cartesianLayout(model, SIZE, [0]);
    const first = g.box({ row: 0, column: 0 });
    expect(first?.x).toBeGreaterThanOrEqual(g.plot.x);
    expect(g.xTicks.length).toBeGreaterThan(1);
    expect(g.xTicks.every(t => /^\d\d:\d\d$/.test(t.label))).toBe(true);
  });
});

describe('matrixLayout', () => {
  const WEEK = ['Mon', 'Tue'].flatMap(day =>
    Array.from({ length: 24 }, (_, hour) => ({ day, hour, n: hour })),
  );
  const model = rowsToMatrix(WEEK, { x: 'hour', y: 'day', value: 'n', formatX: hourLabel });

  it('labels the hours, thinned to fit: the heatmap is no longer missing them', () => {
    const g = matrixLayout(model, { width: 300, height: 120 }, [0, 1]);
    expect(g.xTicks.length).toBeGreaterThan(1);
    expect(g.xTicks.length).toBeLessThan(24);
    expect(g.xTicks[0]?.label).toBe('00:00');
    expect(g.yTicks.map(t => t.label)).toEqual(['Mon', 'Tue']);
    expect(g.plot.x).toBe(3 * 6 + 8);
  });

  it('boxes, picks and shades the cells; a hidden row leaves no gap', () => {
    const g = matrixLayout(model, { width: 300, height: 120 }, [0, 1]);
    const cell = g.box({ row: 1, column: 5 });
    expect(cell && g.pick(cell.x + 1, cell.y + 1)).toEqual({ row: 1, column: 5 });
    expect(g.intensity({ row: 0, column: 0 })).toBe(0.08);
    expect(g.intensity({ row: 0, column: 23 })).toBe(1);
    const hidden = matrixLayout(model, { width: 300, height: 120 }, [1]);
    expect(hidden.box({ row: 1, column: 0 })?.y).toBe(hidden.y(0));
    expect(hidden.box({ row: 0, column: 0 })).toBeNull();
  });
});
