import { describe, expect, it } from '@rstest/core';
import { cellModel, seriesModel } from './chartModel';

const DATA = [
  { t: 1, a: 10, b: null },
  { t: 2, a: 1204.5, b: 3 },
];

describe('seriesModel', () => {
  const model = seriesModel(DATA, {
    x: d => d.t,
    formatX: x => `Day ${x}`,
    series: [
      { key: 'a', label: 'Attacks', value: d => d.a },
      { key: 'b', label: 'Blocked', value: d => d.b },
    ],
  });

  it('reads values by row and column; null is missing, never zero', () => {
    expect(model.shape).toBe('series');
    expect(model.value(0, 1)).toBe(1204.5);
    expect(model.value(1, 0)).toBeNull();
    expect(model.value(5, 0)).toBeNull();
    expect(model.datum(1, 1)).toBe(DATA[1]);
  });

  it('labels columns and formats values in the locale', () => {
    expect(model.formatX(0)).toBe('Day 1');
    expect(model.formatValue(1204.5, 0)).toBe('1,204.5');
    expect(model.columns[1]).toEqual({ key: '2', label: 'Day 2', raw: 2 });
  });

  it('keys a point stably and finds it back', () => {
    expect(model.pointKey({ row: 1, column: 0 })).toBe('b/1');
    expect(model.addressOf('b/1')).toEqual({ row: 1, column: 0 });
    expect(model.addressOf('c/1')).toBeNull();
  });

  it('takes dates as their time', () => {
    const day = new Date(Date.UTC(2026, 0, 1));
    const dated = seriesModel([{ day }], { x: d => d.day, series: [] });
    expect(dated.columns[0]?.raw).toBe(day.getTime());
  });
});

describe('cellModel', () => {
  it('indexes cells by their y and x, in the given order, gaps missing', () => {
    const model = cellModel(
      [
        { day: 'Tue', hour: 1, n: 5 },
        { day: 'Mon', hour: 0, n: 312 },
      ],
      {
        x: c => c.hour,
        y: c => c.day,
        value: c => c.n,
        yOrder: ['Mon', 'Tue'],
        xOrder: [0, 1],
        formatX: h => `${h}:00`,
      },
    );
    expect(model.shape).toBe('cells');
    expect(model.rows.map(r => r.label)).toEqual(['Mon', 'Tue']);
    expect(model.value(0, 0)).toBe(312);
    expect(model.value(1, 1)).toBe(5);
    expect(model.value(0, 1)).toBeNull();
    expect(model.formatX(1)).toBe('1:00');
  });
});
