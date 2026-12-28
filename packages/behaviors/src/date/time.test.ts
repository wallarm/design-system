// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { describe, expect, it } from '@rstest/core';

import {
  compareTemporal,
  dateOf,
  hourCycleOf,
  isISOTime,
  isoTime,
  timeOptions,
  timeParts,
  withTime,
} from './time';

describe('time values', () => {
  it('isISOTime takes HH:mm and HH:mm:ss in range only', () => {
    expect(isISOTime('00:00')).toBe(true);
    expect(isISOTime('23:59:59')).toBe(true);
    expect(isISOTime('24:00')).toBe(false);
    expect(isISOTime('9:30')).toBe(false);
    expect(isISOTime('12:60')).toBe(false);
    expect(isISOTime('12:00:60')).toBe(false);
    expect(isISOTime('2026-01-01T10:00')).toBe(false);
    expect(isISOTime(930)).toBe(false);
  });

  it('timeParts reads a time or the time of a date-time', () => {
    expect(timeParts('2026-01-01T22:00')).toEqual({ hour: 22, minute: 0 });
    expect(timeParts('14:30:15')).toEqual({ hour: 14, minute: 30, second: 15 });
    expect(timeParts('09:05')).toEqual({ hour: 9, minute: 5 });
    // UI SDK partsOf rejections ("values take the input's shape").
    expect(timeParts('25:00')).toBeUndefined();
    expect(timeParts('2026-02-30T10:00')).toBeUndefined();
    expect(timeParts('2026-01-01')).toBeUndefined();
    expect(timeParts('nope')).toBeUndefined();
  });

  it('isoTime builds HH:mm unless a second is given', () => {
    expect(isoTime(9, 5)).toBe('09:05');
    expect(isoTime(23, 59, 7)).toBe('23:59:07');
    expect(isoTime(24, 0)).toBeUndefined();
    expect(isoTime(1.5, 0)).toBeUndefined();
  });

  it('withTime and dateOf', () => {
    expect(withTime('2026-01-01', '09:05')).toBe('2026-01-01T09:05');
    expect(withTime('2026-01-01', { hour: 9, minute: 5, second: 3 })).toBe('2026-01-01T09:05:03');
    expect(() => withTime('2026-02-30', '09:05')).toThrow(RangeError);
    expect(dateOf('2026-01-01T09:05')).toBe('2026-01-01');
    expect(dateOf('2026-01-01')).toBe('2026-01-01');
  });

  // UI SDK "a bound with a date alone takes the whole day".
  it('a bound with a date alone takes the whole day', () => {
    expect(compareTemporal('2026-12-31T23:59', '2026-12-31')).toBe(0);
    expect(compareTemporal('2027-01-01T00:00', '2026-12-31')).toBe(1);
    expect(compareTemporal('09:00', '09:30:00')).toBe(-1);
    expect(compareTemporal('2026-12-30T23:59', '2026-12-31T00:00')).toBe(-1);
  });

  it('hourCycleOf follows the locale', () => {
    expect(hourCycleOf('en-US')).toBe(12);
    expect(hourCycleOf('en-GB')).toBe(24);
    expect(hourCycleOf('ru-RU')).toBe(24);
    expect([12, 24]).toContain(hourCycleOf());
  });

  it('timeOptions lists every step over 24 hours', () => {
    const half = timeOptions(30);
    expect(half).toHaveLength(48);
    expect(half[0]).toBe('00:00');
    expect(half.at(-1)).toBe('23:30');
    expect(timeOptions(15)).toHaveLength(96);
    expect(timeOptions(60)).toHaveLength(24);
    for (const step of [0, -15, Number.NaN, 7.5]) {
      expect(() => timeOptions(step)).toThrow(RangeError);
    }
  });
});
