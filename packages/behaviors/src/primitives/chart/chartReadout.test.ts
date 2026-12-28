import { describe, expect, it } from '@rstest/core';

import { rowsToMatrix, rowsToSeries } from '../../collections/chartData';
import { chartSummary, columnText, pointInfo, pointText } from './chartReadout';

const two = rowsToSeries([{ t: 1, a: 1204, b: null }], {
  x: 't',
  formatX: x => `${String(x)}:00`,
  series: { a: 'Attacks', b: { label: 'Blocked', tone: 'green' } },
});

describe('readout', () => {
  it('reads a point by the shape of the chart', () => {
    expect(pointText(two, pointInfo(two, { row: 0, column: 0 }))).toBe('Attacks, 1:00: 1,204');
    expect(pointText(two, pointInfo(two, { row: 1, column: 0 }))).toBe('Blocked, 1:00: No data');
    const one = rowsToSeries([{ t: 1 }], {
      x: 't',
      series: { a: { label: 'A', value: () => 5 } },
    });
    expect(pointText(one, pointInfo(one, { row: 0, column: 0 }))).toBe('1: 5');
    const heat = rowsToMatrix([{ d: 'Tuesday', h: '14:00', n: 312 }], {
      x: 'h',
      y: 'd',
      value: 'n',
    });
    expect(pointInfo(two, { row: 1, column: 0 }).tone).toBe('green');
    expect(pointText(heat, pointInfo(heat, { row: 0, column: 0 }))).toBe('Tuesday 14:00: 312');
  });

  it('reads a column and sums the chart up', () => {
    expect(columnText(two, 0, [0, 1])).toBe('1:00: Attacks 1,204, Blocked No data');
    expect(chartSummary(two, [0, 1])).toBe('2 series, 1 point, values 1,204 to 1,204.');
    expect(chartSummary(two, [1])).toBe('No data.');
  });
});
