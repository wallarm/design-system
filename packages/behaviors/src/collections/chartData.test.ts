import { describe, expect, it, rs } from '@rstest/core';

import {
  bucketByTime,
  pivotSeries,
  rowsToMatrix,
  rowsToSeries,
  timeLabeller,
  topN,
} from './chartData';

/** Runs `fn` with the local zone set to `zone`. */
const inZone = (zone: string, fn: () => void) => {
  const current = process.env.TZ;
  process.env.TZ = zone;
  try {
    fn();
  } finally {
    process.env.TZ = current;
  }
};

/** Every value of a model, row by row. */
const table = (model: ReturnType<typeof rowsToSeries>) =>
  model.rows.map((_, r) => model.columns.map((_, c) => model.value(r, c)));

describe('rowsToSeries', () => {
  it('sorts number x, reads missing as null, labels by key', () => {
    const model = rowsToSeries(
      [
        { h: 2, a: 5, b: 1 },
        { h: 1, a: 3, b: null },
      ],
      { x: 'h', series: ['a', 'b'] },
    );
    expect(model.xType).toBe('number');
    expect(model.columns.map(c => c.raw)).toEqual([1, 2]);
    expect(table(model)).toEqual([
      [3, 5],
      [null, 1],
    ]);
    expect(model.rows).toEqual([
      { key: 'a', label: 'a' },
      { key: 'b', label: 'b' },
    ]);
    expect(model.datum(0, 1)).toEqual({ h: 2, a: 5, b: 1 });
  });

  it('takes labels, tones, accessors and a value format', () => {
    const model = rowsToSeries([{ day: 'Mon', n: 1204.5 }], {
      x: row => row.day,
      series: {
        n: 'Requests',
        double: { label: 'Twice', tone: 'green', value: row => row.n * 2 },
      },
      formatValue: (value, key) => `${key}:${value}`,
    });
    expect(model.xType).toBe('category');
    expect(model.rows).toEqual([
      { key: 'n', label: 'Requests' },
      { key: 'double', label: 'Twice', tone: 'green' },
    ]);
    expect(model.value(1, 0)).toBe(2409);
    expect(model.formatValue(3, 1)).toBe('double:3');
    expect(model.formatX(0)).toBe('Mon');
  });

  it('reads Dates as time: ms raw, HH:mm labels under a day apart, sorted', () => {
    const at = (h: number) => new Date(Date.UTC(2026, 0, 1, h));
    const model = rowsToSeries(
      [
        { t: at(10), v: 1 },
        { t: at(9), v: 2 },
      ],
      { x: 't', series: ['v'], utc: true },
    );
    expect(model.xType).toBe('time');
    expect(model.utc).toBe(true);
    expect(model.columns.map(c => c.label)).toEqual(['09:00', '10:00']);
    expect(model.columns[0]?.raw).toBe(at(9).getTime());
    const days = rowsToSeries(
      [
        { t: new Date(Date.UTC(2026, 0, 1)), v: 1 },
        { t: new Date(Date.UTC(2026, 0, 2)), v: 1 },
      ],
      { x: 't', series: ['v'], utc: true },
    );
    expect(days.columns.map(c => c.label)).toEqual(['Jan 1', 'Jan 2']);
  });

  it('reads ISO strings as time: parsed, sorted, a date-only string a local midnight', () => {
    const model = rowsToSeries(
      [
        { day: '2026-01-02', v: 2 },
        { day: '2026-01-01', v: 1 },
      ],
      { x: 'day', series: ['v'] },
    );
    expect(model.xType).toBe('time');
    expect(model.columns.map(c => c.raw)).toEqual([
      new Date(2026, 0, 1).getTime(),
      new Date(2026, 0, 2).getTime(),
    ]);
    expect(model.columns.map(c => c.label)).toEqual(['Jan 1', 'Jan 2']);
    expect(table(model)).toEqual([[1, 2]]);
  });

  it('with `xType: time`, leaves out an x that is not a time, warning', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const model = rowsToSeries(
      [
        { at: '2026-01-01T10:00:00Z', v: 1 },
        { at: 'soon', v: 2 },
      ],
      { x: 'at', series: ['v'], xType: 'time', utc: true },
    );
    expect(model.columns.map(c => c.label)).toEqual(['Jan 1, 10:00']);
    expect(warn.mock.calls[0]?.[0]).toContain('WDS-B070');
    warn.mockRestore();
  });

  it('warns on a repeated x and keeps the last row', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const model = rowsToSeries(
      [
        { x: 1, v: 1 },
        { x: 1, v: 2 },
      ],
      { x: 'x', series: ['v'] },
    );
    expect(model.value(0, 0)).toBe(2);
    expect(warn.mock.calls[0]?.[0]).toContain('WDS-B070');
    warn.mockRestore();
  });

  it('keys points stably, a "/" in a key included', () => {
    const model = rowsToSeries([{ path: '/api/v1', n: 1 }], {
      x: 'path',
      series: { n: 'By/host' },
    });
    expect(model.pointKey({ row: 0, column: 0 })).toBe('["n","/api/v1"]');
    expect(model.addressOf('["n","/api/v1"]')).toEqual({ row: 0, column: 0 });
    expect(model.addressOf('n/1')).toBeNull();
    expect(model.rowIndex('n')).toBe(0);
  });
});

describe('pivotSeries', () => {
  const LOG = [
    { d: 'Mon', t: 'xss' },
    { d: 'Mon', t: 'sqli' },
    { d: 'Mon', t: 'xss' },
    { d: 'Tue', t: 'sqli' },
  ];

  it('counts by category, ties keep first seen, absent pairs read 0', () => {
    const model = pivotSeries(LOG, { x: 'd', by: 't' });
    expect(model.rows.map(r => r.key)).toEqual(['xss', 'sqli']);
    expect(model.columns.map(c => c.key)).toEqual(['Mon', 'Tue']);
    expect(table(model)).toEqual([
      [2, 0],
      [1, 1],
    ]);
  });

  it('sums a value, leaving absent pairs missing, and keeps the top', () => {
    const model = pivotSeries(
      [
        { d: 1, t: 'a', n: 5 },
        { d: 1, t: 'b', n: 1 },
        { d: 2, t: 'c', n: 2 },
        { d: 2, t: 'a', n: 1 },
      ],
      { x: 'd', by: 't', value: 'n', top: 1, labels: { a: 'Alpha' } },
    );
    expect(model.rows).toEqual([
      { key: 'a', label: 'Alpha' },
      { key: 'other', label: 'Other', tone: 'slate' },
    ]);
    expect(table(model)).toEqual([
      [5, 1],
      [1, 2],
    ]);
  });

  it('sums numeric-string values as numbers', () => {
    const model = pivotSeries(
      [
        { d: 1, t: 'a', n: '3' },
        { d: 1, t: 'a', n: '5' },
      ],
      { x: 'd', by: 't', value: 'n' },
    );
    expect(table(model)).toEqual([[8]]);
  });
});

describe('bucketByTime', () => {
  const at = (hms: string) => new Date(`2026-03-08T${hms}Z`);

  it('counts per bucket from the first event, filling the gaps with 0', () => {
    const model = bucketByTime([at('09:00:30'), at('09:04:00'), at('09:16:00')], {
      at: d => d,
      every: '5 minutes',
      utc: true,
    });
    expect(model.xType).toBe('time');
    expect(model.columns.map(c => c.label)).toEqual(['09:00', '09:05', '09:10', '09:15']);
    expect(model.rows).toEqual([{ key: 'events', label: 'Events' }]);
    expect(table(model)).toEqual([[2, 0, 0, 1]]);
  });

  it('sums a value by category, parses ISO strings and skips invalid ones', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const model = bucketByTime(
      [
        { at: '2026-03-08T09:10:00Z', path: '/a', ms: 3 },
        { at: '2026-03-08T10:20:00Z', path: '/b', ms: 4 },
        { at: '2026-03-08T10:40:00Z', path: '/a', ms: 1 },
        { at: 'never', path: '/a', ms: 9 },
      ],
      { at: 'at', every: 'hour', value: 'ms', by: 'path', utc: true, fill: null },
    );
    expect(model.rows.map(r => r.key)).toEqual(['/a', '/b']);
    expect(table(model)).toEqual([
      [3, 1],
      [null, 4],
    ]);
    expect(warn.mock.calls[0]?.[0]).toContain('WDS-B070');
    warn.mockRestore();
  });

  it('keeps a local day at midnight across a daylight-saving change', () => {
    // Whatever the test zone, every bucket starts at a local midnight.
    const days = [8, 9, 10].map(d => new Date(2026, 2, d, 12));
    const model = bucketByTime(days, { at: d => d, every: 'day' });
    expect(model.columns).toHaveLength(3);
    for (const column of model.columns) {
      const start = new Date(Number(column.raw));
      expect([start.getHours(), start.getMinutes()]).toEqual([0, 0]);
    }
    expect(table(model)).toEqual([[1, 1, 1]]);
  });

  it('labels local days as days across the spring change (Europe/Berlin)', () => {
    inZone('Europe/Berlin', () => {
      const model = bucketByTime([new Date(2026, 2, 27, 10), new Date(2026, 2, 30, 10)], {
        at: d => d,
        every: 'day',
      });
      expect(model.columns.map(c => c.label)).toEqual(['Mar 27', 'Mar 28', 'Mar 29', 'Mar 30']);
      expect(model.formatX(2)).toBe('Mar 29');
    });
  });

  it('labels one bucket by its interval', () => {
    const one = (every: 'hour' | 'day') =>
      bucketByTime([new Date(Date.UTC(2026, 0, 5, 13, 20))], { at: d => d, every, utc: true })
        .columns[0]?.label;
    expect(one('hour')).toBe('13:00');
    expect(one('day')).toBe('Jan 5');
  });

  it('dates the clock when buckets under a day span days', () => {
    const model = bucketByTime(
      [new Date(Date.UTC(2026, 2, 8, 1)), new Date(Date.UTC(2026, 2, 10, 1))],
      { at: d => d, every: '12 hours', utc: true },
    );
    expect(model.columns.map(c => c.label)).toEqual([
      'Mar 8, 00:00',
      'Mar 8, 12:00',
      'Mar 9, 00:00',
      'Mar 9, 12:00',
      'Mar 10, 00:00',
    ]);
  });

  it('steps a part of a day by elapsed time', () => {
    const model = bucketByTime(
      [new Date(Date.UTC(2026, 2, 8, 1)), new Date(Date.UTC(2026, 2, 9, 1))],
      { at: d => d, every: '0.5 days', utc: true },
    );
    expect(model.columns).toHaveLength(3);
  });

  it('throws over 50 000 buckets, naming the interval', () => {
    expect(() =>
      bucketByTime([at('00:00:00'), new Date('2026-04-08T00:00:00Z')], {
        at: d => d,
        every: 'second',
        utc: true,
      }),
    ).toThrow(/every second/);
  });

  it('throws on an interval it cannot read', () => {
    expect(() => bucketByTime([at('00:00:00')], { at: d => d, every: '1e3 seconds' })).toThrow(
      /not an interval/,
    );
  });
});

describe('rowsToMatrix', () => {
  it('sums repeated cells, sorts number x and leaves absent cells missing', () => {
    const model = rowsToMatrix(
      [
        { x: 1, y: 'Mon', n: 2 },
        { x: 1, y: 'Mon', n: 3 },
        { x: 0, y: 'Tue', n: 1 },
      ],
      { x: 'x', y: 'y', value: 'n', valueLabel: 'Attacks' },
    );
    expect(model.shape).toBe('cells');
    expect(model.valueLabel).toBe('Attacks');
    expect(model.columns.map(c => c.raw)).toEqual([0, 1]);
    expect(model.rows.map(r => r.label)).toEqual(['Mon', 'Tue']);
    expect(table(model)).toEqual([
      [null, 5],
      [1, null],
    ]);
  });

  it('reads ISO string x as time', () => {
    const model = rowsToMatrix(
      [
        { at: '2026-03-08T10:00:00Z', service: 'Auth' },
        { at: '2026-03-08T09:00:00Z', service: 'Auth' },
      ],
      { x: 'at', y: 'service', utc: true },
    );
    expect(model.xType).toBe('time');
    expect(model.columns.map(c => c.label)).toEqual(['09:00', '10:00']);
  });

  it('takes the given orders, a y format and a fill', () => {
    const model = rowsToMatrix([{ x: 'b', y: 2 }], {
      x: 'x',
      y: 'y',
      xOrder: ['a', 'b'],
      yOrder: [1, 2],
      formatY: y => `#${y}`,
      fill: 0,
    });
    expect(model.rows.map(r => r.label)).toEqual(['#1', '#2']);
    expect(table(model)).toEqual([
      [0, 0],
      [0, 1],
    ]);
  });
});

describe('timeLabeller', () => {
  it('reads one time: a midnight as its day, else the date and the clock', () => {
    const midnight = Date.UTC(2026, 0, 5);
    expect(timeLabeller([midnight], { utc: true })(midnight)).toBe('Jan 5');
    const noon = Date.UTC(2026, 0, 5, 13, 20);
    expect(timeLabeller([noon], { utc: true })(noon)).toBe('Jan 5, 13:20');
  });
});

describe('topN', () => {
  const model = rowsToSeries([{ x: 'a', r1: 50, r2: 40, r3: 30, r4: 20, r5: null }], {
    x: 'x',
    series: ['r1', 'r2', 'r3', 'r4', 'r5'],
  });

  it('keeps the n largest and folds the rest into Other', () => {
    const top = topN(model, 2);
    expect(top.rows.map(r => r.key)).toEqual(['r1', 'r2', 'other']);
    expect(table(top)).toEqual([[50], [40], [50]]);
    expect(topN(model, 2, { other: false }).rows).toHaveLength(2);
    expect(topN(model, 9)).toBe(model);
  });

  it('folds columns too', () => {
    const wide = rowsToSeries(
      [
        { x: 'a', v: 1 },
        { x: 'b', v: 9 },
        { x: 'c', v: 3 },
      ],
      { x: 'x', series: ['v'] },
    );
    const top = topN(wide, 1, { axis: 'columns', other: 'Rest' });
    expect(top.columns.map(c => c.label)).toEqual(['b', 'Rest']);
    expect(table(top)).toEqual([[9, 4]]);
  });
});
