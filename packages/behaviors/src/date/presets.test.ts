import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { dateRangePreset } from './presets';

// Expected tuples written from recon date-core.md §3.3 (Zag formulas), not computed.
describe('dateRangePreset', () => {
  afterEach(() => {
    rs.useRealTimers();
  });

  it('all 13 presets on Wednesday 2026-12-02, Sunday week', () => {
    const at = { today: '2026-12-02', weekStartsOn: 0 };
    expect(dateRangePreset('thisWeek', at)).toEqual(['2026-11-29', '2026-12-05']);
    expect(dateRangePreset('lastWeek', at)).toEqual(['2026-11-22', '2026-11-28']);
    expect(dateRangePreset('thisMonth', at)).toEqual(['2026-12-01', '2026-12-02']);
    expect(dateRangePreset('lastMonth', at)).toEqual(['2026-11-01', '2026-11-30']);
    expect(dateRangePreset('thisQuarter', at)).toEqual(['2026-10-01', '2026-12-02']);
    expect(dateRangePreset('lastQuarter', at)).toEqual(['2026-07-01', '2026-09-30']);
    expect(dateRangePreset('thisYear', at)).toEqual(['2026-01-01', '2026-12-02']);
    expect(dateRangePreset('lastYear', at)).toEqual(['2025-01-01', '2025-12-31']);
    expect(dateRangePreset('last3Days', at)).toEqual(['2026-11-30', '2026-12-02']);
    expect(dateRangePreset('last7Days', at)).toEqual(['2026-11-26', '2026-12-02']);
    expect(dateRangePreset('last14Days', at)).toEqual(['2026-11-19', '2026-12-02']);
    expect(dateRangePreset('last30Days', at)).toEqual(['2026-11-03', '2026-12-02']);
    expect(dateRangePreset('last90Days', at)).toEqual(['2026-09-04', '2026-12-02']);
  });

  it('weeks on a Sunday and on a Saturday', () => {
    const sunday = { today: '2026-11-29' };
    expect(dateRangePreset('thisWeek', sunday)).toEqual(['2026-11-29', '2026-12-05']);
    expect(dateRangePreset('lastWeek', sunday)).toEqual(['2026-11-22', '2026-11-28']);
    const saturday = { today: '2026-12-05' };
    expect(dateRangePreset('thisWeek', saturday)).toEqual(['2026-11-29', '2026-12-05']);
    expect(dateRangePreset('lastWeek', saturday)).toEqual(['2026-11-22', '2026-11-28']);
    expect(dateRangePreset('thisWeek', { today: '2026-12-02', weekStartsOn: 1 })).toEqual([
      '2026-11-30',
      '2026-12-06',
    ]);
  });

  it('quarters across a year boundary and last month from a 31st', () => {
    expect(dateRangePreset('thisQuarter', { today: '2026-01-15' })).toEqual([
      '2026-01-01',
      '2026-01-15',
    ]);
    expect(dateRangePreset('lastQuarter', { today: '2026-01-15' })).toEqual([
      '2025-10-01',
      '2025-12-31',
    ]);
    expect(dateRangePreset('lastMonth', { today: '2026-03-31' })).toEqual([
      '2026-02-01',
      '2026-02-28',
    ]);
  });

  it('throws on a today that is not a date', () => {
    expect(() => dateRangePreset('thisYear', { today: '2026-02-30' })).toThrow(RangeError);
  });

  it('today defaults to todayDate()', () => {
    rs.useFakeTimers({ toFake: ['Date'] });
    rs.setSystemTime(new Date(2026, 11, 2, 12));
    expect(dateRangePreset('last3Days')).toEqual(['2026-11-30', '2026-12-02']);
  });
});
