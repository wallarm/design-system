import { describe, expect, it } from '@rstest/core';
import { rowsToMatrix } from '@wallarm-org/behaviors';

import { rangeLayout } from './rangeLayout';

const at = (hm: string) => new Date(`2026-03-08T${hm}:00Z`);
const MINUTE = 60_000;
const model = rowsToMatrix(
  [
    { service: 'Auth', start: at('10:00'), end: at('11:00') },
    { service: 'Search', start: at('11:00'), end: at('12:00') },
    { service: 'Auth', start: at('11:30'), end: at('11:40') },
  ],
  { x: 'start', y: 'service', value: i => i.end.getTime() - i.start.getTime(), utc: true },
);

describe('rangeLayout', () => {
  it('puts a range from its start to its end on its lane, inside the gutters', () => {
    const g = rangeLayout(model, { width: 400, height: 100 }, [0, 1]);
    // 'Search' is the widest lane label: 6 × 6 + 12.
    expect(g.plot).toEqual({ x: 48, y: 8, width: 344, height: 72 });
    const auth = g.box({ row: 0, column: 0 });
    // 10:00 to 11:00 of a 10:00–12:00 span: the first half of the plot.
    expect(auth).toMatchObject({ x: 48, width: 172 });
    expect(g.box({ row: 1, column: 0 })).toBeNull();
    expect(g.yTicks.map(t => t.label)).toEqual(['Auth', 'Search']);
    expect(g.xTicks.map(t => t.label)).toContain('11:00');
    expect(model.value(0, 2)).toBe(10 * MINUTE);
  });

  it('picks the range whose start is nearest, on the lane under the pointer', () => {
    const g = rangeLayout(model, { width: 400, height: 100 }, [0, 1]);
    const late = g.box({ row: 0, column: 2 });
    expect(late && g.pick(late.x + 1, late.y + 1)).toEqual({ row: 0, column: 2 });
    expect(g.pick(50, (late?.y ?? 0) + 1)).toEqual({ row: 0, column: 0 });
  });

  it('picks the range under the pointer before a nearer start', () => {
    const lanes = rowsToMatrix(
      [
        { service: 'Auth', start: at('10:00'), end: at('11:20') },
        { service: 'Auth', start: at('11:30'), end: at('11:40') },
      ],
      { x: 'start', y: 'service', value: i => i.end.getTime() - i.start.getTime(), utc: true },
    );
    const g = rangeLayout(lanes, { width: 400, height: 100 }, [0]);
    const long = g.box({ row: 0, column: 0 });
    // Near the end of the long range: 11:30 starts nearer, but the pointer is on 10:00–11:20.
    const px = (long?.x ?? 0) + (long?.width ?? 0) - 2;
    expect(g.pick(px, (long?.y ?? 0) + 1)).toEqual({ row: 0, column: 0 });
  });

  it('a hidden lane leaves no gap', () => {
    const g = rangeLayout(model, { width: 400, height: 100 }, [1]);
    expect(g.box({ row: 0, column: 0 })).toBeNull();
    expect(g.yTicks.map(t => t.label)).toEqual(['Search']);
  });
});
