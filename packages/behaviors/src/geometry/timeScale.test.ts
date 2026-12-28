import { afterAll, beforeAll, describe, expect, it } from '@rstest/core';

import { timeScale, timeTicks } from './timeScale';

const HOUR = 3_600_000;

describe('timeScale', () => {
  it('spaces times by elapsed time, takes Dates and inverts to a Date', () => {
    const t0 = Date.UTC(2026, 0, 1);
    const scale = timeScale([new Date(t0), t0 + 10 * HOUR], [0, 100]);
    expect(scale(t0 + HOUR)).toBe(10);
    expect(scale(new Date(t0 + 7 * HOUR))).toBe(70);
    expect(scale.invert(50)).toEqual(new Date(t0 + 5 * HOUR));
  });

  it('ticks months on the first, in UTC', () => {
    const ticks = timeTicks(Date.UTC(2026, 0, 15), Date.UTC(2026, 6, 15), 6, { utc: true });
    expect(ticks.map(d => d.toISOString().slice(0, 10))).toEqual([
      '2026-02-01',
      '2026-03-01',
      '2026-04-01',
      '2026-05-01',
      '2026-06-01',
      '2026-07-01',
    ]);
  });

  it('ticks seconds, minutes, weeks and years at round places', () => {
    const t0 = Date.UTC(2026, 0, 1, 10, 0, 7);
    const minutes = timeTicks(t0, t0 + 50 * 60_000, 10, { utc: true });
    expect(minutes[0]?.toISOString()).toBe('2026-01-01T10:05:00.000Z');
    const [first, second] = minutes;
    if (!first || !second) throw new Error('expected two minute ticks');
    expect(second.getTime() - first.getTime()).toBe(5 * 60_000);
    const weeks = timeTicks(Date.UTC(2026, 0, 1), Date.UTC(2026, 2, 1), 8, { utc: true });
    expect(weeks.every(d => d.getUTCDay() === 0)).toBe(true);
    const years = timeTicks(Date.UTC(2000, 5), Date.UTC(2040, 5), 4, { utc: true });
    expect(years.map(d => d.getUTCFullYear())).toEqual([2010, 2020, 2030, 2040]);
  });
});

describe('timeTicks across a daylight-saving change (America/New_York, 2026-03-08)', () => {
  const tz = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = 'America/New_York';
  });
  afterAll(() => {
    process.env.TZ = tz;
  });

  it('keeps day ticks at local midnight, one 23-hour day apart', () => {
    const ticks = timeTicks(new Date(2026, 2, 5, 12), new Date(2026, 2, 11, 12), 6);
    expect(ticks.map(d => d.getDate())).toEqual([6, 7, 8, 9, 10, 11]);
    expect(ticks.every(d => d.getHours() === 0)).toBe(true);
    const gaps = ticks
      .slice(1)
      .map((d, i) => (d.getTime() - (ticks[i]?.getTime() ?? Number.NaN)) / HOUR);
    expect(gaps).toEqual([24, 24, 23, 24, 24]);
  });

  it('steps hour ticks by elapsed time: one an hour through the change', () => {
    const ticks = timeTicks(new Date(2026, 2, 8, 0), new Date(2026, 2, 8, 6), 6);
    const gaps = ticks.slice(1).map((d, i) => d.getTime() - (ticks[i]?.getTime() ?? Number.NaN));
    expect(gaps.every(gap => gap === HOUR)).toBe(true);
    expect(ticks.map(d => d.getHours())).toEqual([0, 1, 3, 4, 5, 6]);
  });
});
