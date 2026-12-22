// A time scale and calendar ticks without a chart library: a Date (or its time) to a pixel, and
// ticks on round units, an hour or less by elapsed time, a day or more by the calendar, in local
// time or UTC. Local day ticks stay at midnight across a daylight-saving change.
import { niceTicks, tickStep } from './linearScale';

/**
 * A continuous scale over time: a Date or its time in ms to a pixel, and back with `invert`.
 * @experimental
 */
export interface TimeScale {
  (value: number | Date): number;
  /** The time at a pixel. */
  invert(px: number): Date;
  /** The ends in ms. */
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  /** About `count` round times inside the domain (10 by default), as `timeTicks` steps them. */
  ticks(count?: number): Date[];
}

type Unit = 'Seconds' | 'Minutes' | 'Hours' | 'Date' | 'Month' | 'FullYear';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Every step a tick can take, shortest first, with its length in ms. A week is 7 days.
const STEPS: [Unit, number, number][] = [
  ['Seconds', 1, SECOND],
  ['Seconds', 5, 5 * SECOND],
  ['Seconds', 15, 15 * SECOND],
  ['Seconds', 30, 30 * SECOND],
  ['Minutes', 1, MINUTE],
  ['Minutes', 5, 5 * MINUTE],
  ['Minutes', 15, 15 * MINUTE],
  ['Minutes', 30, 30 * MINUTE],
  ['Hours', 1, HOUR],
  ['Hours', 3, 3 * HOUR],
  ['Hours', 6, 6 * HOUR],
  ['Hours', 12, 12 * HOUR],
  ['Date', 1, DAY],
  ['Date', 2, 2 * DAY],
  ['Date', 7, 7 * DAY],
  ['Month', 1, 30 * DAY],
  ['Month', 3, 91 * DAY],
  ['FullYear', 1, 365 * DAY],
];

const toMs = (value: number | Date) => (value instanceof Date ? value.getTime() : value);

/** A date's field, in local time or UTC. */
const get = (date: Date, unit: Unit, utc: boolean) =>
  utc ? date[`getUTC${unit}`]() : date[`get${unit}`]();
const set = (date: Date, unit: Unit, value: number, utc: boolean) =>
  utc ? date[`setUTC${unit}`](value) : date[`set${unit}`](value);

/** The start of the `step`-long `unit` that holds `ms`: a week starts on Sunday. */
function floor(ms: number, unit: Unit, step: number, utc: boolean) {
  const date = new Date(ms);
  const units: Unit[] = ['FullYear', 'Month', 'Date', 'Hours', 'Minutes', 'Seconds'];
  if (utc) date.setUTCMilliseconds(0);
  else date.setMilliseconds(0);
  for (const smaller of units.slice(units.indexOf(unit) + 1)) {
    set(date, smaller, smaller === 'Date' ? 1 : 0, utc);
  }
  const at = get(date, unit, utc);
  const weekday = utc ? date.getUTCDay() : date.getDay();
  if (unit === 'Date' && step === 7) set(date, 'Date', at - weekday, utc);
  else if (unit === 'Date') set(date, 'Date', Math.floor((at - 1) / step) * step + 1, utc);
  else set(date, unit, Math.floor(at / step) * step, utc);
  return date;
}

/**
 * A calendar or clock unit a time floors to and steps by: a week starts on Sunday.
 * @experimental
 */
export type TimeUnit = 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';

const UNITS: Record<TimeUnit, [Unit, number]> = {
  second: ['Seconds', 1],
  minute: ['Minutes', 1],
  hour: ['Hours', 1],
  day: ['Date', 1],
  week: ['Date', 7],
  month: ['Month', 1],
  year: ['FullYear', 1],
};

/**
 * The start of the `unit` that holds `ms`, in local time unless `utc`: a local day starts at
 * midnight across a daylight-saving change.
 * @experimental
 */
export function timeFloor(ms: number, unit: TimeUnit, utc = false): number {
  const [field, step] = UNITS[unit];
  return floor(ms, field, step, utc).getTime();
}

/**
 * `ms` moved by `n` of `unit` on the calendar, in local time unless `utc`: a day later is the same
 * clock time the next day, 23 or 25 hours away across a daylight-saving change.
 * @experimental
 */
export function timeOffset(ms: number, unit: TimeUnit, n: number, utc = false): number {
  const [field, step] = UNITS[unit];
  const date = new Date(ms);
  set(date, field, get(date, field, utc) + n * step, utc);
  return date.getTime();
}

/**
 * About `count` round times from `start` to `end` (both kept): seconds, minutes and hours step by
 * elapsed time; days, weeks (from Sunday), months and years by the calendar, in local time unless
 * `utc`. Under a second or over many years, 1-2-5 steps of ms or years.
 * @experimental
 */
export function timeTicks(
  start: number | Date,
  end: number | Date,
  count = 10,
  options: { utc?: boolean } = {},
): Date[] {
  const utc = !!options.utc;
  let lo = toMs(start);
  let hi = toMs(end);
  if (lo > hi) [lo, hi] = [hi, lo];
  const target = (hi - lo) / Math.max(1, count);
  if (!target || target < SECOND) return niceTicks(lo, hi, count).map(ms => new Date(ms));
  let best = STEPS[0] as [Unit, number, number];
  for (const step of STEPS) {
    if (Math.abs(Math.log(step[2] / target)) < Math.abs(Math.log(best[2] / target))) best = step;
  }
  let [unit, step] = best;
  if (target > 365 * DAY) {
    const years = (ms: number) => get(new Date(ms), 'FullYear', utc);
    step = Math.max(1, tickStep(years(lo), years(hi), count));
    unit = 'FullYear';
  }
  const ticks: Date[] = [];
  let date = floor(lo, unit, step, utc);
  if (unit === 'Seconds' || unit === 'Minutes' || unit === 'Hours') {
    const length = step * (unit === 'Hours' ? HOUR : unit === 'Minutes' ? MINUTE : SECOND);
    for (let ms = date.getTime(); ms <= hi; ms += length) if (ms >= lo) ticks.push(new Date(ms));
    return ticks;
  }
  while (date.getTime() <= hi) {
    if (date.getTime() >= lo) ticks.push(date);
    date = new Date(date);
    // The calendar step: a local day stays at midnight when the day is 23 or 25 hours long.
    set(date, unit, get(date, unit, utc) + step, utc);
  }
  return ticks;
}

/**
 * A time scale from `domain` (Dates or ms) to `range`: linear in elapsed time, so irregular or
 * missing timestamps keep their real spacing; `clamp` keeps pixels inside the range. Its `ticks`
 * are `timeTicks`, local unless `utc`. Draw a model's x over `column.raw`.
 * @experimental
 */
export function timeScale(
  domain: readonly [number | Date, number | Date],
  range: readonly [number, number],
  options: { utc?: boolean; clamp?: boolean } = {},
): TimeScale {
  const d0 = toMs(domain[0]);
  const d1 = toMs(domain[1]);
  const [r0, r1] = range;
  const span = d1 - d0;
  const scale = ((value: number | Date) => {
    if (!span) return (r0 + r1) / 2;
    let t = (toMs(value) - d0) / span;
    if (options.clamp) t = Math.min(1, Math.max(0, t));
    return r0 + t * (r1 - r0);
  }) as TimeScale;
  return Object.assign(scale, {
    invert: (px: number) => new Date(r1 === r0 ? d0 : d0 + ((px - r0) / (r1 - r0)) * span),
    domain: [d0, d1] as const,
    range: [r0, r1] as const,
    ticks: (count = 10) => timeTicks(d0, d1, count, { utc: options.utc }),
  });
}
