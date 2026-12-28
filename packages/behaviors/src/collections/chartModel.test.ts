import { describe, expect, it, rs } from '@rstest/core';

import { tableModel } from './chartModel';

const model = tableModel({
  shape: 'series',
  rows: [
    { key: 'a', label: 'Attacks' },
    { key: 'b', label: 'Blocked' },
  ],
  columns: [
    { key: '1', label: 'Day 1', raw: 1 },
    { key: '2', label: 'Day 2', raw: 2 },
  ],
  values: Float64Array.from([10, 1204.5, Number.NaN, 3]),
  formatValue: value => value.toLocaleString('en-US'),
});

describe('tableModel', () => {
  it('reads values by row and column; NaN is missing, never zero', () => {
    expect(model.value(0, 1)).toBe(1204.5);
    expect(model.value(1, 0)).toBeNull();
    expect(model.value(5, 0)).toBeNull();
    expect(model.formatX(1)).toBe('Day 2');
  });

  it('defaults what the data utilities fill in', () => {
    expect(model).toMatchObject({ xType: 'category', utc: false, valueLabel: 'Value' });
    expect(model.locale).toBe('en-US');
  });

  it('keys a point stably and finds it back', () => {
    expect(model.pointKey({ row: 1, column: 0 })).toBe('["b","1"]');
    expect(model.addressOf('["b","1"]')).toEqual({ row: 1, column: 0 });
    expect(model.addressOf('["c","1"]')).toBeNull();
    expect(model.rowIndex('c')).toBe(-1);
  });

  it('warns in development when two columns share a key', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    tableModel({
      shape: 'series',
      rows: [],
      columns: [
        { key: '1', label: '1', raw: 1 },
        { key: '1', label: '1', raw: 1 },
      ],
      values: new Float64Array(0),
      formatValue: String,
    });
    expect(warn.mock.calls[0]?.[0]).toContain('WDS-B007');
    warn.mockRestore();
  });
});
