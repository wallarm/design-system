// The default presets (DS labels, `Calendar.tsx:85-105`; range formulas recon date-core.md §3.3)
// resolved on two fixed days, and read again across a midnight (OB-D2 fix).
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { todayDate } from '@wallarm-org/behaviors';

import { DEFAULT_RANGE_PRESETS, DEFAULT_SINGLE_PRESETS, resolvePreset } from './presets';

const resolveAll = (presets: typeof DEFAULT_SINGLE_PRESETS, today: string) =>
  presets.map(({ label, shortcut, value }) => [label, shortcut, resolvePreset(value, today)]);

describe('DEFAULT_SINGLE_PRESETS', () => {
  it('on Wednesday 2026-12-02', () => {
    expect(resolveAll(DEFAULT_SINGLE_PRESETS, '2026-12-02')).toEqual([
      ['Today', 'T', '2026-12-02'],
      ['Yesterday', 'Y', '2026-12-01'],
      ['1 week ago', 'W', '2026-11-25'],
      ['2 weeks ago', '2', '2026-11-18'],
      ['1st of this month', 'M', '2026-12-01'],
      ['1st of last month', 'L', '2026-11-01'],
      ['1 month ago', '3', '2026-11-02'],
      ['3 months ago', '9', '2026-09-03'],
    ]);
  });

  it('on Wednesday 2026-07-08', () => {
    expect(resolveAll(DEFAULT_SINGLE_PRESETS, '2026-07-08')).toEqual([
      ['Today', 'T', '2026-07-08'],
      ['Yesterday', 'Y', '2026-07-07'],
      ['1 week ago', 'W', '2026-07-01'],
      ['2 weeks ago', '2', '2026-06-24'],
      ['1st of this month', 'M', '2026-07-01'],
      ['1st of last month', 'L', '2026-06-01'],
      ['1 month ago', '3', '2026-06-08'],
      ['3 months ago', '9', '2026-04-09'],
    ]);
  });
});

describe('DEFAULT_RANGE_PRESETS (DS labels; Today = last3Days, Last 3 months = lastQuarter, OB-D3)', () => {
  it('on Wednesday 2026-12-02 (weeks start on Sunday)', () => {
    expect(resolveAll(DEFAULT_RANGE_PRESETS, '2026-12-02')).toEqual([
      ['Today', 'T', ['2026-11-30', '2026-12-02']],
      ['Last week', 'W', ['2026-11-22', '2026-11-28']],
      ['Last 2 weeks', '2', ['2026-11-19', '2026-12-02']],
      ['This month', 'M', ['2026-12-01', '2026-12-31']],
      ['Last month', 'L', ['2026-11-01', '2026-11-30']],
      ['Last 3 months', '3', ['2026-07-01', '2026-09-30']],
      ['Last 90 days', '9', ['2026-09-04', '2026-12-02']],
    ]);
  });

  it('on Wednesday 2026-07-08', () => {
    expect(resolveAll(DEFAULT_RANGE_PRESETS, '2026-07-08')).toEqual([
      ['Today', 'T', ['2026-07-06', '2026-07-08']],
      ['Last week', 'W', ['2026-06-28', '2026-07-04']],
      ['Last 2 weeks', '2', ['2026-06-25', '2026-07-08']],
      ['This month', 'M', ['2026-07-01', '2026-07-31']],
      ['Last month', 'L', ['2026-06-01', '2026-06-30']],
      ['Last 3 months', '3', ['2026-04-01', '2026-06-30']],
      ['Last 90 days', '9', ['2026-04-10', '2026-07-08']],
    ]);
  });
});

describe('resolvePreset', () => {
  it('passes an ISO date and a range through, names a range, calls a function', () => {
    expect(resolvePreset('2026-01-05', '2026-12-02')).toBe('2026-01-05');
    expect(resolvePreset(['2026-01-05', '2026-01-09'], '2026-12-02')).toEqual([
      '2026-01-05',
      '2026-01-09',
    ]);
    expect(resolvePreset('thisWeek', '2026-12-02')).toEqual(['2026-11-29', '2026-12-05']);
    expect(resolvePreset(today => `${today}T09:00`, '2026-12-02')).toBe('2026-12-02T09:00');
  });
});

describe('read at the press (OB-D2 fix)', () => {
  afterEach(() => {
    rs.useRealTimers();
  });

  it('one preset object gives two todays across a midnight', () => {
    rs.useFakeTimers({ toFake: ['Date'] });
    const today = DEFAULT_SINGLE_PRESETS[0];
    if (!today) throw new Error('no Today preset');
    rs.setSystemTime(new Date('2026-12-02T23:59:00'));
    const before = resolvePreset(today.value, todayDate());
    rs.setSystemTime(new Date('2026-12-03T00:01:00'));
    const after = resolvePreset(today.value, todayDate());
    expect([before, after]).toEqual(['2026-12-02', '2026-12-03']);
  });
});
