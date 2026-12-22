import { describe, expect, it } from '@rstest/core';
import { cellModel, seriesModel } from '../../collections/chartModel';
import { bandScale, pointScale } from '../../geometry/bandScale';
import { linearScale } from '../../geometry/linearScale';
import { stack } from '../../geometry/stack';
import { cartesian, cells } from './chartLayout';

const model = seriesModel(
  [
    { x: 'a', p: 2, q: 3 },
    { x: 'b', p: 4, q: null },
  ],
  {
    x: d => d.x,
    series: [
      { key: 'p', label: 'P', value: d => d.p },
      { key: 'q', label: 'Q', value: d => d.q },
    ],
  },
);
const y = linearScale([0, 10], [100, 0]);

describe('cartesian', () => {
  it('locates points and picks the nearest column, then the nearest row', () => {
    const x = pointScale(2, [0, 100]);
    const layout = cartesian(model, { x: x.center, y, visibleRows: [0, 1] });
    expect(layout.locate({ row: 0, column: 1 })).toEqual({ x: 100, y: 60 });
    expect(layout.locate({ row: 1, column: 1 })).toBeNull();
    expect(layout.pick(10, 72)).toEqual({ row: 1, column: 0 });
    expect(layout.pick(10, 85)).toEqual({ row: 0, column: 0 });
    // Q is missing at b: P is the only row there.
    expect(layout.pick(90, 0)).toEqual({ row: 0, column: 1 });
    // A hidden row is neither located nor picked.
    const hidden = cartesian(model, { x: x.center, y, visibleRows: [0] });
    expect(hidden.locate({ row: 1, column: 0 })).toBeNull();
    expect(hidden.pick(10, 72)).toEqual({ row: 0, column: 0 });
  });

  it('bisects a reversed axis too', () => {
    const x = pointScale(2, [100, 0]);
    const layout = cartesian(model, { x: x.center, y, visibleRows: [0] });
    expect(layout.pick(95, 50)).toEqual({ row: 0, column: 0 });
  });

  it('boxes stacked segments and picks only a segment under the pointer with snap "point"', () => {
    const x = bandScale(2, [0, 100], { paddingInner: 0.5 });
    const st = stack(2, 2, model.value, { rows: [0, 1] });
    const layout = cartesian(model, {
      x: x.center,
      bandwidth: x.bandwidth,
      y,
      stack: st,
      snap: 'point',
      visibleRows: [0, 1],
    });
    // P 0..2, Q 2..5 at a: a 33.3px band centered at 16.7.
    expect(layout.locate({ row: 1, column: 0 })).toMatchObject({ y: 50, height: 30 });
    expect(layout.pick(16, 60)).toEqual({ row: 1, column: 0 });
    expect(layout.pick(16, 90)).toEqual({ row: 0, column: 0 });
    expect(layout.pick(16, 10)).toBeNull();
    expect(layout.pick(45, 90)).toBeNull();
  });
});

describe('cells', () => {
  it('locates and picks bands, null in a gap or a missing cell', () => {
    const heat = cellModel(
      [
        { h: 0, d: 'Mon', n: 1 },
        { h: 1, d: 'Mon', n: 2 },
        { h: 0, d: 'Tue', n: 3 },
      ],
      { x: c => c.h, y: c => c.d, value: c => c.n },
    );
    const layout = cells(heat, {
      x: bandScale(2, [0, 100], { paddingInner: 0.2 }),
      y: bandScale(2, [0, 40]),
      visibleRows: [0, 1],
    });
    expect(layout.locate({ row: 1, column: 0 })).toMatchObject({ y: 20, height: 20 });
    expect(layout.pick(70, 10)).toEqual({ row: 0, column: 1 });
    expect(layout.pick(70, 30)).toBeNull();
    expect(layout.pick(50, 10)).toBeNull();
  });
});
