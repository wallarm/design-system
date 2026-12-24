import { afterAll, beforeAll, describe, expect, it } from '@rstest/core';

import {
  elapsedDays,
  elapsedMonths,
  elapsedYears,
  formatAbsoluteDate,
  formatAbsoluteTime,
  formatChartDate,
  formatChartDateTime,
  formatChartHour,
  formatChartTimezone,
  formatCompactRelativeTime,
  formatRelativeTime,
  formatTimeOnly,
  formatTimezone,
  toInstant,
} from './formatDateTime';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const originalTZ = process.env.TZ;
const inZone = (zone: string) => {
  beforeAll(() => {
    process.env.TZ = zone;
  });
  afterAll(() => {
    process.env.TZ = originalTZ;
  });
};

describe('formatCompactRelativeTime (NotificationCenter.test.tsx:462-473)', () => {
  inZone('Europe/Berlin');
  const now = new Date('2026-06-15T12:00:00Z');
  const ago = (ms: number) => new Date(now.getTime() - ms);

  it.each([
    [59_000, 'now'],
    [-5 * MIN, 'now'],
    [3 * MIN, '3m'],
    [59 * MIN, '59m'],
    [23 * HOUR, '23h'],
    [6 * DAY, '6d'],
    [7 * DAY, '1w'],
    [27 * DAY, '3w'],
    [40 * DAY, '6 May'],
    [400 * DAY, '11 May, 2025'],
  ])('%i ms ago → %s', (ms, expected) => {
    expect(formatCompactRelativeTime(ago(ms), now)).toBe(expected);
  });

  it('returns an em dash for an invalid date', () => {
    expect(formatCompactRelativeTime(new Date('nope'), now)).toBe('—');
  });
});

describe('formatRelativeTime ladder', () => {
  inZone('Europe/Berlin');
  const local = (s: string) => new Date(s);
  const at = () => local('2026-06-15T12:00:00');
  const ago = (ms: number) => new Date(at().getTime() - ms);

  it.each([
    [30_000, 'Just now'],
    [-5 * MIN, 'Just now'],
    [5 * MIN, '5 min ago'],
    [HOUR, '1 hour ago'],
    [5 * HOUR, '5 hours ago'],
    [24 * HOUR, 'Yesterday, 12:00'],
    [47 * HOUR, 'Yesterday, 13:00'],
    [3 * DAY, '3 days ago'],
    [7 * DAY, '1 week ago'],
    [20 * DAY, '2 weeks ago'],
    [35 * DAY, '1 month ago'],
    [100 * DAY, '3 months ago'],
    [400 * DAY, '11 May, 2025'],
  ])('%i ms ago → %s', (ms, expected) => {
    expect(formatRelativeTime(ago(ms), at())).toBe(expected);
  });

  it('reads the hour cycle and the order', () => {
    expect(formatRelativeTime(ago(47 * HOUR), at(), { hourCycle: 12 })).toBe('Yesterday, 01:00 PM');
    expect(formatRelativeTime(ago(400 * DAY), at(), { order: 'month-first' })).toBe('May 11, 2025');
  });

  it('drops the year under one year even across a new year (OB-D9, copied)', () => {
    const now = local('2026-01-10T12:00:00');
    expect(formatRelativeTime(local('2025-06-15T12:00:00'), now)).toBe('15 Jun');
    expect(formatRelativeTime(local('2025-06-15T12:00:00'), now, { order: 'month-first' })).toBe(
      'Jun 15',
    );
  });

  it('floors 28 days inside one calendar month at 1 month ago (OB-D5)', () => {
    const now = local('2026-03-29T12:00:00');
    const value = local('2026-03-01T12:00:00');
    expect(elapsedMonths(now, value)).toBe(0);
    expect(formatRelativeTime(value, now)).toBe('1 month ago');
  });

  it('returns an em dash for an invalid date', () => {
    expect(formatRelativeTime(new Date(Number.NaN), at())).toBe('—');
  });
});

describe('absolute formatters', () => {
  inZone('Europe/Berlin');
  const value = () => new Date('2026-06-11T14:32:07');

  it('formatAbsoluteTime', () => {
    expect(formatAbsoluteTime(value())).toBe('11 Jun, 2026 14:32:07 GMT+2');
    expect(formatAbsoluteTime(value(), { hourCycle: 12, showSeconds: false })).toBe(
      '11 Jun, 2026 02:32 PM GMT+2',
    );
    expect(formatAbsoluteTime(value(), { order: 'month-first', hourCycle: 12 })).toBe(
      'Jun 11, 2026 02:32:07 PM GMT+2',
    );
    expect(formatAbsoluteTime(new Date('x'))).toBe('—');
  });

  it('formatAbsoluteDate omits the year in the current calendar year', () => {
    expect(formatAbsoluteDate(value(), new Date('2026-12-31T23:00:00'))).toBe('11 Jun');
    expect(formatAbsoluteDate(value(), new Date('2027-01-01T00:00:00'))).toBe('11 Jun, 2026');
  });

  it('formatTimeOnly', () => {
    expect(formatTimeOnly(value())).toBe('14:32 GMT+2');
    expect(formatTimeOnly(new Date('2026-06-11T00:05:00'), { hourCycle: 12 })).toBe(
      '12:05 AM GMT+2',
    );
  });

  it('chart formatters: 12 h unpadded, invalid → empty', () => {
    expect(formatChartHour(value(), { hourCycle: 12 })).toBe('2:32 PM');
    expect(formatChartHour(value())).toBe('14:32');
    expect(formatChartDate(value())).toBe('11 Jun');
    expect(formatChartDate(value(), { order: 'month-first', withYear: true })).toBe('Jun 11, 2026');
    expect(formatChartDateTime(value(), { order: 'month-first', hourCycle: 12 })).toBe(
      'Jun 11 2:32 PM',
    );
    expect(formatChartTimezone(value().getTime())).toBe('GMT+2');
    expect(formatChartHour('nope')).toBe('');
    expect(formatChartDate({})).toBe('');
    expect(formatChartTimezone(null)).toBe('');
  });
});

describe('formatTimezone', () => {
  it('UTC', () => {
    const prev = process.env.TZ;
    process.env.TZ = 'UTC';
    expect(formatTimezone(new Date('2026-06-11T12:00:00Z'))).toBe('UTC');
    process.env.TZ = 'Europe/Berlin';
    expect(formatTimezone(new Date('2026-06-11T12:00:00Z'))).toBe('GMT+2');
    process.env.TZ = 'Asia/Kolkata';
    expect(formatTimezone(new Date('2026-06-11T12:00:00Z'))).toBe('GMT+5:30');
    process.env.TZ = 'America/Los_Angeles';
    expect(formatTimezone(new Date('2026-06-11T12:00:00Z'))).toBe('GMT-7');
    process.env.TZ = prev;
  });
});

describe('toInstant', () => {
  inZone('America/Los_Angeles');

  it('reads a date-only string as local midnight (OB-D4)', () => {
    const d = toInstant('2026-01-05');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([
      2026, 0, 5, 0, 0,
    ]);
    expect(formatChartDate('2026-01-05')).toBe('5 Jan');
  });

  it('keeps years under 100 and rejects impossible days', () => {
    expect(toInstant('0099-03-01').getFullYear()).toBe(99);
    expect(Number.isNaN(+toInstant('2026-02-30'))).toBe(true);
  });

  it('reads instants, numbers and dates as is', () => {
    expect(+toInstant('2026-01-05T10:00:00Z')).toBe(Date.parse('2026-01-05T10:00:00Z'));
    expect(+toInstant(1_000)).toBe(1_000);
    const d = new Date(5);
    expect(toInstant(d)).toBe(d);
  });
});

describe('elapsed helpers', () => {
  inZone('Europe/Berlin');

  it('count full local days across a DST switch', () => {
    expect(elapsedDays(new Date('2026-03-30T00:00:00'), new Date('2026-03-29T00:00:00'))).toBe(1);
    expect(elapsedDays(new Date('2026-03-30T23:59:00'), new Date('2026-03-30T00:00:00'))).toBe(0);
    expect(elapsedDays(new Date('2026-03-01T00:00:00'), new Date('2026-03-05T00:00:00'))).toBe(-4);
  });

  it('months: Feb end and the last-day rule', () => {
    expect(elapsedMonths(new Date('2026-02-28T00:00:00'), new Date('2026-01-31T00:00:00'))).toBe(1);
    expect(elapsedMonths(new Date('2026-04-30T00:00:00'), new Date('2026-01-31T00:00:00'))).toBe(2);
  });

  it('years', () => {
    expect(elapsedYears(new Date('2026-06-10T00:00:00'), new Date('2025-06-11T00:00:00'))).toBe(0);
    expect(elapsedYears(new Date('2026-06-11T00:00:00'), new Date('2025-06-11T00:00:00'))).toBe(1);
  });
});
