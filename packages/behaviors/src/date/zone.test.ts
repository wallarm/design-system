import { afterAll, beforeAll, describe, expect, it } from '@rstest/core';

import { fromLocalDateTime, toLocalDateTime } from './zone';

describe('toLocalDateTime', () => {
  it('Europe/Berlin across the spring gap and the autumn overlap', () => {
    expect(toLocalDateTime('2026-03-29T00:30:00Z', 'Europe/Berlin')).toBe('2026-03-29T01:30:00');
    expect(toLocalDateTime('2026-03-29T01:30:00Z', 'Europe/Berlin')).toBe('2026-03-29T03:30:00');
    expect(toLocalDateTime('2026-10-25T00:30:00Z', 'Europe/Berlin')).toBe('2026-10-25T02:30:00');
    expect(toLocalDateTime('2026-10-25T01:30:00Z', 'Europe/Berlin')).toBe('2026-10-25T02:30:00');
  });

  it('America/New_York across the spring gap and the autumn overlap', () => {
    expect(toLocalDateTime('2026-03-08T06:30:00Z', 'America/New_York')).toBe('2026-03-08T01:30:00');
    expect(toLocalDateTime('2026-03-08T07:30:00Z', 'America/New_York')).toBe('2026-03-08T03:30:00');
    expect(toLocalDateTime('2026-11-01T05:30:00Z', 'America/New_York')).toBe('2026-11-01T01:30:00');
    expect(toLocalDateTime('2026-11-01T06:30:00Z', 'America/New_York')).toBe('2026-11-01T01:30:00');
  });

  it('a half-hour offset, a Date and a number', () => {
    expect(toLocalDateTime('2026-01-05T00:00:00Z', 'Asia/Kolkata')).toBe('2026-01-05T05:30:00');
    expect(toLocalDateTime(new Date('2026-01-05T23:45:10Z'), 'Asia/Kolkata')).toBe(
      '2026-01-06T05:15:10',
    );
    expect(toLocalDateTime(Date.parse('2026-01-05T12:00:00Z'), 'UTC')).toBe('2026-01-05T12:00:00');
  });

  it('midnight reads as 00, not 24', () => {
    expect(toLocalDateTime('2026-01-05T00:00:00Z', 'UTC')).toBe('2026-01-05T00:00:00');
  });

  // A cached default-zone formatter would keep the zone it was built in.
  it('without a zone follows a later process.env.TZ change', () => {
    const saved = process.env.TZ;
    try {
      process.env.TZ = 'Asia/Tokyo';
      expect(toLocalDateTime('2026-07-08T23:30:00Z')).toBe('2026-07-09T08:30:00');
      process.env.TZ = 'America/Los_Angeles';
      expect(toLocalDateTime('2026-07-08T23:30:00Z')).toBe('2026-07-08T16:30:00');
    } finally {
      if (saved === undefined) delete process.env.TZ;
      else process.env.TZ = saved;
    }
  });
});

describe('fromLocalDateTime in the runtime zone', () => {
  let saved: string | undefined;
  beforeAll(() => {
    saved = process.env.TZ;
    process.env.TZ = 'Europe/Berlin';
  });
  afterAll(() => {
    if (saved === undefined) delete process.env.TZ;
    else process.env.TZ = saved;
  });

  it('a spring-gap time moves forward', () => {
    const d = fromLocalDateTime('2026-03-29T02:30');
    expect([d.getHours(), d.getMinutes()]).toEqual([3, 30]);
    expect(d.toISOString()).toBe('2026-03-29T01:30:00.000Z');
  });

  it('a date alone is local midnight', () => {
    const d = fromLocalDateTime('2026-01-05');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([
      2026, 0, 5, 0, 0,
    ]);
  });

  it('years 0-99 stay themselves', () => {
    expect(fromLocalDateTime('0020-01-05T10:00').getFullYear()).toBe(20);
  });

  it('an autumn-overlap time takes the first occurrence', () => {
    expect(fromLocalDateTime('2026-10-25T02:30').toISOString()).toBe('2026-10-25T00:30:00.000Z');
  });

  it('round-trips outside gaps', () => {
    for (const x of ['2026-01-05T10:15:30', '2026-07-08T23:59:59', '2026-03-29T03:00:00']) {
      expect(toLocalDateTime(fromLocalDateTime(x))).toBe(x);
    }
  });

  it('throws on garbage', () => {
    expect(() => fromLocalDateTime('2026-02-30')).toThrow(RangeError);
    expect(() => fromLocalDateTime('2026-01-05T25:00')).toThrow(RangeError);
  });
});
