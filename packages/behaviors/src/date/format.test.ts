// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import {
  dateFormatter,
  formatDate,
  formatDateRange,
  formatDateToParts,
  monthNames,
  todayDate,
  weekdayNames,
} from './format';

afterEach(() => {
  rs.useRealTimers();
});

describe('names and labels', () => {
  it('a date’s label is its long form in the locale', () => {
    expect(formatDate('2026-10-16', 'en-US')).toBe('Friday, October 16, 2026');
    expect(formatDate('2026-10-16', 'de')).toBe('Freitag, 16. Oktober 2026');
  });

  it("labels never move a day, whatever the runtime's time zone", () => {
    expect(formatDate('2026-10-16', 'en-US', { day: 'numeric' })).toBe('16');
    expect(formatDate('0033-01-05', 'en-US', { year: 'numeric' })).toBe('33');
  });

  it('formatters are cached per locale and options, pinned to UTC', () => {
    const formatter = dateFormatter('en-US', { month: 'long' });
    expect(dateFormatter('en-US', { month: 'long' })).toBe(formatter);
    expect(formatter.resolvedOptions().timeZone).toBe('UTC');
  });

  it('parts are the formatter’s parts', () => {
    const parts = formatDateToParts('2026-10-16', 'en-US', { month: 'long', day: 'numeric' });
    expect(parts.find(part => part.type === 'month')?.value).toBe('October');
    expect(parts.find(part => part.type === 'day')?.value).toBe('16');
  });

  it('a locale on another calendar labels the Gregorian grid it shows', () => {
    expect(formatDate('2026-10-16', 'fa-IR', { month: 'numeric', numberingSystem: 'latn' })).toBe(
      '10',
    );
    expect(
      formatDate('2026-10-16', 'th-TH', { year: 'numeric', numberingSystem: 'latn' }),
    ).toContain('2569');
  });

  it('ranges read as one phrase, with the same spaces on every ICU', () => {
    expect(formatDateRange('2026-10-16', '2026-10-20', 'en-US')).toBe('Oct 16 – 20, 2026');
    expect(
      formatDateRange('2026-10-01', '2026-11-01', 'en-US', { month: 'long', year: 'numeric' }),
    ).toBe('October – November 2026');
    expect(
      formatDateRange('2026-10-01', '2026-11-01', 'ru-RU', { month: 'long', year: 'numeric' }),
    ).toBe('октябрь 2026 г. – ноябрь 2026 г.');
  });

  it('month names stand alone, as a heading or a select shows them', () => {
    expect(monthNames('en-US')[9]).toBe('October');
    expect(monthNames('ru')[0]).toBe('январь');
    expect(monthNames('en-US', 'short')).toEqual([
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ]);
  });

  it('weekday names start on the day asked for', () => {
    expect(weekdayNames('en-US')).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(weekdayNames('en-US', 'short', 0)).toEqual([
      'Sun',
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
    ]);
    expect(weekdayNames('en-US', 'short', 1)).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ]);
    expect(weekdayNames('en-US', 'long', 1)[0]).toBe('Monday');
    expect(weekdayNames('en-US', 'narrow', 6)).toEqual(['S', 'S', 'M', 'T', 'W', 'T', 'F']);
  });

  // UI SDK 29dd15f0.
  it("two-letter weekday names fall back to short ones where they'd repeat", () => {
    expect(weekdayNames('en-US', 'two-letter')).toEqual(['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']);
    expect(weekdayNames('de-DE', 'two-letter', 1)[0]).toBe('Mo');
    expect(weekdayNames('ar', 'two-letter')).toEqual(weekdayNames('ar'));
  });

  it('two-letter weekday names cut between whole characters', () => {
    const short = weekdayNames('ml');
    weekdayNames('ml', 'two-letter').forEach((name, day) => {
      expect(short[day]?.startsWith(name)).toBe(true);
      expect(name).not.toMatch(/\u0d4d$/);
    });
  });

  it('today is the date in the time zone asked for', () => {
    rs.useFakeTimers({ toFake: ['Date'] });
    rs.setSystemTime(Date.UTC(2026, 9, 16, 23, 30));
    expect(todayDate('UTC')).toBe('2026-10-16');
    expect(todayDate('Asia/Tokyo')).toBe('2026-10-17');
    expect(todayDate('America/Los_Angeles')).toBe('2026-10-16');
  });

  // Added: a cached default-zone formatter would keep the zone it was built in.
  it('today without a zone follows a later process.env.TZ change', () => {
    const saved = process.env.TZ;
    rs.useFakeTimers({ toFake: ['Date'] });
    rs.setSystemTime(Date.parse('2026-07-08T23:30:00Z'));
    try {
      process.env.TZ = 'Asia/Tokyo';
      expect(todayDate()).toBe('2026-07-09');
      expect(todayDate('UTC')).toBe('2026-07-08');
      process.env.TZ = 'America/Los_Angeles';
      expect(todayDate()).toBe('2026-07-08');
      expect(todayDate('UTC')).toBe('2026-07-08');
    } finally {
      if (saved === undefined) delete process.env.TZ;
      else process.env.TZ = saved;
    }
  });
});
