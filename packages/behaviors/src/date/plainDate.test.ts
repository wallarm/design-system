// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { afterAll, beforeAll, describe, expect, it } from '@rstest/core';

import {
  addDays,
  addMonths,
  addYears,
  clampDate,
  dateParts,
  daysBetween,
  daysInMonth,
  endOfMonth,
  endOfWeek,
  isISODate,
  isoDate,
  isSameMonth,
  monthGrid,
  startOfMonth,
  startOfWeek,
  toISODate,
  weekday,
} from './plainDate';

describe('ISO dates', () => {
  it("a real date is an ISO date, and an impossible one isn't", () => {
    expect(isISODate('2026-10-16')).toBe(true);
    expect(isISODate('2028-02-29')).toBe(true);
    expect(isISODate('2026-02-29')).toBe(false);
    expect(isISODate('2026-13-01')).toBe(false);
    expect(isISODate('2026-1-16')).toBe(false);
    expect(isISODate('2026-10-16T00:00')).toBe(false);
    expect(isISODate(null)).toBe(false);
  });

  it('leap years follow the Gregorian rule', () => {
    expect(isISODate('2024-02-29')).toBe(true);
    expect(isISODate('1900-02-29')).toBe(false);
    expect(isISODate('2000-02-29')).toBe(true);
  });

  it('dates split into their parts and back', () => {
    expect(dateParts('2026-10-16')).toEqual({ year: 2026, month: 10, day: 16 });
    expect(dateParts(null)).toBeUndefined();
    expect(isoDate(2026, 10, 16)).toBe('2026-10-16');
    expect(isoDate(33, 1, 5)).toBe('0033-01-05');
    expect(isoDate(2026, 2, 30)).toBeUndefined();
  });

  it('a Date gives the year, month and day its user saw, in any time zone', () => {
    expect(toISODate(new Date(2026, 9, 16))).toBe('2026-10-16');
    expect(toISODate(new Date(2026, 9, 16, 23, 59))).toBe('2026-10-16');
    expect(toISODate(new Date(Number.NaN))).toBeUndefined();
  });

  it('anything with a year, month and day converts, like a Temporal.PlainDate', () => {
    expect(toISODate({ year: 2026, month: 10, day: 16 })).toBe('2026-10-16');
    expect(toISODate('2026-10-16')).toBe('2026-10-16');
    expect(toISODate('October 16')).toBeUndefined();
    expect(toISODate(null)).toBeUndefined();
  });

  it('months have their lengths, with February 29 in leap years only', () => {
    expect(daysInMonth(2026, 1)).toBe(31);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(1900, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(2026, 13)).toBe(0);
  });
});

describe('date arithmetic', () => {
  it('adding days crosses months, years and daylight saving changes', () => {
    expect(addDays('2026-10-31', 1)).toBe('2026-11-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-03-29', -1)).toBe('2026-03-28');
    expect(addDays('2026-10-16', 365)).toBe('2027-10-16');
  });

  it('adding months keeps the day where it can', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
    expect(addMonths('2026-11-16', 2)).toBe('2027-01-16');
    expect(addMonths('2026-01-16', -13)).toBe('2024-12-16');
  });

  it('adding years moves February 29 to February 28 in a common year', () => {
    expect(addYears('2028-02-29', 1)).toBe('2029-02-28');
    expect(addYears('2024-02-29', 1)).toBe('2025-02-28');
    expect(addYears('2026-10-16', -10)).toBe('2016-10-16');
  });

  it('arithmetic stays within the years an ISO date can hold', () => {
    expect(addDays('9999-12-31', 1)).toBe('9999-12-31');
    expect(addMonths('0001-01-16', -1)).toBe('0001-01-01');
    expect(addYears('9999-06-01', 1)).toBe('9999-12-31');
  });

  it('days between counts whole days, whatever the time zone', () => {
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31);
    expect(daysBetween('2026-10-20', '2026-10-16')).toBe(-4);
    expect(daysBetween('2000-01-01', '2026-10-16')).toBe(9785);
  });

  it('weekdays count from Sunday, like Date#getDay', () => {
    expect(weekday('2026-10-16')).toBe(5);
    expect(weekday('2026-10-18')).toBe(0);
    expect(weekday('1970-01-01')).toBe(4);
    expect(weekday('1969-12-31')).toBe(3);
    expect(weekday('0001-01-01')).toBe(1);
  });

  it('weeks start on the day asked for', () => {
    expect(startOfWeek('2026-10-16')).toBe('2026-10-11');
    expect(startOfWeek('2026-10-16', 1)).toBe('2026-10-12');
    expect(startOfWeek('2026-10-12', 1)).toBe('2026-10-12');
    expect(startOfWeek('2026-10-16', 6)).toBe('2026-10-10');
    expect(endOfWeek('2026-10-16', 1)).toBe('2026-10-18');
  });

  it('the start and end of the month are its first and last days', () => {
    expect(startOfMonth('2026-10-16')).toBe('2026-10-01');
    expect(endOfMonth('2026-02-10')).toBe('2026-02-28');
    expect(endOfMonth('2026-10-16')).toBe('2026-10-31');
    expect(isSameMonth('2026-10-01', '2026-10-31')).toBe(true);
    expect(isSameMonth('2026-10-01', '2025-10-01')).toBe(false);
  });

  it('a date is clamped between optional bounds', () => {
    expect(clampDate('2026-10-16', '2026-10-20')).toBe('2026-10-20');
    expect(clampDate('2026-10-16', null, '2026-10-01')).toBe('2026-10-01');
    expect(clampDate('2026-10-16')).toBe('2026-10-16');
  });

  it("a date that isn't real throws, so a bad value fails loudly", () => {
    expect(() => addDays('2026-02-30', 1)).toThrow(RangeError);
    expect(() => addMonths('garbage', 1)).toThrow(RangeError);
    expect(() => daysBetween('2026-10-16', '')).toThrow(RangeError);
  });
});

// Added: the calendar difference holds across both DST weekends, whatever the runtime zone.
describe.each(['Europe/Berlin', 'America/New_York'])('across DST in %s', zone => {
  let saved: string | undefined;
  beforeAll(() => {
    saved = process.env.TZ;
    process.env.TZ = zone;
  });
  afterAll(() => {
    if (saved === undefined) delete process.env.TZ;
    else process.env.TZ = saved;
  });

  it('days between is the calendar difference', () => {
    // Berlin: Mar 29 / Oct 25 2026; New York: Mar 8 / Nov 1 2026.
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
    expect(daysBetween('2026-10-31', '2026-11-02')).toBe(2);
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
    expect(addDays('2026-11-01', 1)).toBe('2026-11-02');
    expect(toISODate(new Date(2026, 2, 29, 0, 30))).toBe('2026-03-29');
  });
});

describe('month grids', () => {
  it('six weeks starting on Sunday, with the months around it filling in', () => {
    const weeks = monthGrid('2026-10-16');
    expect(weeks).toHaveLength(6);
    expect(weeks[0]).toEqual([
      '2026-09-27',
      '2026-09-28',
      '2026-09-29',
      '2026-09-30',
      '2026-10-01',
      '2026-10-02',
      '2026-10-03',
    ]);
    expect(weeks[5]?.[6]).toBe('2026-11-07');
  });

  it("weeks start on the locale's day", () => {
    expect(monthGrid('2026-10-01', { weekStartsOn: 1 })[0]?.[0]).toBe('2026-09-28');
    expect(monthGrid('2026-11-01', { weekStartsOn: 1 })[0]?.[0]).toBe('2026-10-26');
  });

  it('without fixed weeks, a grid has only the weeks the month touches (Zag oracle counts)', () => {
    expect(monthGrid('2026-02-01', { fixedWeeks: false })).toHaveLength(4);
    expect(monthGrid('2026-03-01', { fixedWeeks: false })).toHaveLength(5);
    expect(monthGrid('2026-10-01', { fixedWeeks: false })).toHaveLength(5);
    expect(monthGrid('2026-08-01', { fixedWeeks: false })).toHaveLength(6);
    for (const month of ['2026-02-01', '2026-03-01', '2026-08-01']) {
      expect(monthGrid(month, { fixedWeeks: true })).toHaveLength(6);
    }
  });
});
