// Differential oracle (R178): the lab formatter against the date-fns-based DS formatters, which
// are imported here, in a test only. Every string must be equal, except the two named fixes:
// OB-D5 (`0 months ago` → `1 month ago`) and OB-D4 (date-only strings, asserted separately).
import { afterAll, describe, expect, it } from '@rstest/core';
import { differenceInDays, differenceInMonths, differenceInYears } from 'date-fns';
import * as ds from '../../components/SimpleCharts/lib/timeFormatters';
import * as dsUtil from '../../utils/formatDateTime';
import * as lab from './formatDateTime';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const STEP = 7 * HOUR + 13 * MIN; // co-prime with 24 h: every hour of day is hit

const ORDERS = ['day-first', 'month-first'] as const;
const CYCLES = [12, 24] as const;
const WITH_OPTIONS = ORDERS.flatMap(order => CYCLES.map(hourCycle => ({ order, hourCycle })));

// Local wall-clock `now`s: a DST-change week, a month end, a new year, a mid-month day.
const NOWS = [
  '2026-03-29T12:00:00',
  '2026-01-31T23:30:00',
  '2026-01-01T00:30:00',
  '2026-07-15T09:17:00',
];
const THRESHOLDS = [MIN, HOUR, 24 * HOUR, 48 * HOUR, 7 * DAY, 28 * DAY, 150 * DAY, 365 * DAY];
const DST_SWITCHES = [
  '2024-03-31T00:30:00Z',
  '2024-10-27T00:30:00Z',
  '2025-03-30T00:30:00Z',
  '2025-10-26T00:30:00Z',
  '2026-03-29T00:30:00Z',
];

const values = (now: Date): Date[] => {
  const out: Date[] = [];
  const t = now.getTime();
  for (let v = t + 2 * HOUR; v > t - 2 * 366 * DAY; v -= STEP) out.push(new Date(v));
  for (const th of THRESHOLDS) for (const d of [-MIN, 0, MIN]) out.push(new Date(t - th + d));
  for (const iso of DST_SWITCHES) {
    for (let h = 0; h < 4; h++) out.push(new Date(Date.parse(iso) + h * HOUR));
  }
  // Month ends and new years: the last minute of each month and the first of the next.
  for (let m = 0; m < 26; m++) {
    const first = new Date(now.getFullYear(), now.getMonth() - m, 1);
    out.push(new Date(first.getTime() - MIN), first, new Date(first.getTime() + MIN));
  }
  return out;
};

const originalTZ = process.env.TZ;
afterAll(() => {
  process.env.TZ = originalTZ;
});

describe.each(['Europe/Berlin', 'Asia/Kolkata'])('lab formatter equals date-fns in %s', zone => {
  it('every formatter over the sweep', () => {
    process.env.TZ = zone;
    const started = Date.now();
    const mismatches: string[] = [];
    let ob5 = 0;
    let rows = 0;
    const check = (name: string, actual: string, expected: string) => {
      rows++;
      if (actual !== expected) mismatches.push(`${name}: ${actual} vs ${expected}`);
    };

    for (const nowText of NOWS) {
      const now = new Date(nowText);
      for (const v of values(now)) {
        const key = `${now.toISOString()} ${v.toISOString()}`;
        check(`days ${key}`, String(lab.elapsedDays(now, v)), String(differenceInDays(now, v)));
        check(
          `months ${key}`,
          String(lab.elapsedMonths(now, v)),
          String(differenceInMonths(now, v)),
        );
        check(`years ${key}`, String(lab.elapsedYears(now, v)), String(differenceInYears(now, v)));

        for (const o of WITH_OPTIONS) {
          const tag = `${key} ${o.order} ${o.hourCycle}`;
          const expected = dsUtil.formatRelativeTime(v, now, o);
          const actual = lab.formatRelativeTime(v, now, o);
          if (expected === '0 months ago') {
            ob5++;
            check(`relative OB-D5 ${tag}`, actual, '1 month ago');
          } else check(`relative ${tag}`, actual, expected);
          check(
            `compact ${tag}`,
            lab.formatCompactRelativeTime(v, now, o),
            dsUtil.formatCompactRelativeTime(v, now, o),
          );
          for (const showSeconds of [true, false]) {
            check(
              `absoluteTime ${tag} ${showSeconds}`,
              lab.formatAbsoluteTime(v, { ...o, showSeconds }),
              dsUtil.formatAbsoluteTime(v, { ...o, showSeconds }),
            );
          }
          check(
            `chartDateTime ${tag}`,
            lab.formatChartDateTime(v, o),
            ds.formatChartDateTime(v, o),
          );
        }
        for (const order of ORDERS) {
          check(
            `absoluteDate ${key} ${order}`,
            lab.formatAbsoluteDate(v, now, { order }),
            dsUtil.formatAbsoluteDate(v, now, { order }),
          );
          for (const withYear of [true, false]) {
            check(
              `chartDate ${key} ${order} ${withYear}`,
              lab.formatChartDate(v.getTime(), { order, withYear }),
              ds.formatChartDate(v.getTime(), { order, withYear }),
            );
          }
        }
        for (const hourCycle of CYCLES) {
          check(
            `timeOnly ${key} ${hourCycle}`,
            lab.formatTimeOnly(v, { hourCycle }),
            dsUtil.formatTimeOnly(v, { hourCycle }),
          );
          check(
            `chartHour ${key} ${hourCycle}`,
            lab.formatChartHour(v.toISOString(), { hourCycle }),
            ds.formatChartHour(v.toISOString(), { hourCycle }),
          );
        }
        check(`timezone ${key}`, lab.formatTimezone(v), dsUtil.formatTimezone(v));
        check(`chartTimezone ${key}`, lab.formatChartTimezone(v), ds.formatChartTimezone(v));
        const dateOnly = v.toISOString().slice(0, 10);
        check(
          `chartDate date-only ${dateOnly}`,
          lab.formatChartDate(dateOnly),
          ds.formatChartDate(dateOnly),
        );
      }
    }

    expect(mismatches.slice(0, 20)).toEqual([]);
    expect(rows).toBeGreaterThan(300_000);
    if (zone === 'Europe/Berlin') expect(ob5).toBeGreaterThan(0);
    expect(Date.now() - started).toBeLessThan(20_000);
  });
});

describe('date-only strings (OB-D4)', () => {
  it('are local midnight in the lab, UTC midnight through new Date', () => {
    process.env.TZ = 'America/Los_Angeles';
    const now = new Date('2026-01-10T12:00:00');
    expect(dsUtil.formatAbsoluteDate(new Date('2026-01-05'), now)).toBe('4 Jan');
    expect(lab.formatAbsoluteDate(lab.toInstant('2026-01-05'), now)).toBe('5 Jan');
    // Instants other than date-only strings read as `new Date` reads them.
    const instant = '2026-01-05T10:00:00Z';
    expect(+lab.toInstant(instant)).toBe(+new Date(instant));
  });
});
