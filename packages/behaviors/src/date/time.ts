// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Times and local date-times as the strings native inputs submit: `HH:mm[:ss]`
// and `YYYY-MM-DDTHH:mm[:ss]` (a wall clock, no zone). Lifted from UI SDK's
// date-input model so calendars, dropdowns and inputs share one reading.
import { type ISODate, isISODate } from './plainDate';

/**
 * A time of day, `HH:mm` or `HH:mm:ss` by granularity, like `"09:30"`. What `<input type="time">` submits.
 * @stable
 */
type ISOTime = string;

/**
 * A local date and time, `YYYY-MM-DDTHH:mm[:ss]`, with no zone. What `<input type="datetime-local">` submits.
 * @stable
 */
type ISODateTime = string;

/**
 * A 12 or 24 hour clock.
 * @stable
 */
type HourCycle = 12 | 24;

/**
 * The fields of a time: an hour from 0 to 23, a minute and an optional second.
 * @stable
 */
type TimeParts = { hour: number; minute: number; second?: number };

type Parts = { date?: ISODate; time?: TimeParts };

const timePattern = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;
const strictTime = /^\d{2}:\d{2}(:\d{2})?$/;

const pad = (value: number, length: number) => String(value).padStart(length, '0');

// UI SDK `partsOf`: a date, a time, or both joined by `T`. Exported for the date-input model;
// not on the root barrel.
function partsOf(value: unknown): Parts | undefined {
  if (typeof value !== 'string') return undefined;
  const [datePart, timePart] = value.includes('T')
    ? value.split('T')
    : timePattern.test(value)
      ? ['', value]
      : [value, ''];
  const parts: Parts = {};
  if (datePart) {
    if (!isISODate(datePart)) return undefined;
    parts.date = datePart;
  }
  if (timePart) {
    const match = timePattern.exec(timePart);
    if (!match) return undefined;
    const [hour, minute] = [Number(match[1]), Number(match[2])];
    const second = match[3] === undefined ? undefined : Number(match[3]);
    if (hour > 23 || minute > 59 || (second ?? 0) > 59) return undefined;
    parts.time = second === undefined ? { hour, minute } : { hour, minute, second };
  }
  return parts.date || parts.time ? parts : undefined;
}

/**
 * Whether a value is a real ISO time, `HH:mm` or `HH:mm:ss`. `"24:00"` and `"9:30"` aren't.
 * @stable
 */
function isISOTime(value: unknown): value is ISOTime {
  return typeof value === 'string' && strictTime.test(value) && timeParts(value) !== undefined;
}

/**
 * The hour, minute and second of a time or of a date-time's time, or undefined when it has none.
 * @stable
 */
function timeParts(value: string): TimeParts | undefined {
  return partsOf(value)?.time;
}

/**
 * A time from its fields, `HH:mm` unless a second is given, or undefined when it isn't a real time.
 * @stable
 */
function isoTime(hour: number, minute: number, second?: number): ISOTime | undefined {
  const fields = second === undefined ? [hour, minute] : [hour, minute, second];
  const limits = [23, 59, 59];
  if (fields.some((field, i) => !Number.isInteger(field) || field < 0 || field > (limits[i] ?? 0)))
    return undefined;
  return fields.map(field => pad(field, 2)).join(':');
}

/**
 * A local date-time from a date and a time. Throws a `RangeError` on a date or time that isn't real.
 * @stable
 */
function withTime(date: ISODate, time: ISOTime | TimeParts): ISODateTime {
  const parts = typeof time === 'string' ? timeParts(time) : time;
  const text = parts && isoTime(parts.hour, parts.minute, parts.second);
  if (!isISODate(date) || !text) {
    throw new RangeError(`Invalid date or time: ${date} ${JSON.stringify(time)}`);
  }
  return `${date}T${text}`;
}

/**
 * The date of a date or date-time. Throws a `RangeError` when the value has no real date.
 * @stable
 */
function dateOf(value: ISODate | ISODateTime): ISODate {
  const date = partsOf(value)?.date;
  if (!date) throw new RangeError(`Invalid date: ${value}`);
  return date;
}

// Sorts as text: `YYYY-MM-DDTHH:mm:ss`, or `HH:mm:ss` for a time.
function sortKey({ date, time }: Parts) {
  const clock = time
    ? `${pad(time.hour, 2)}:${pad(time.minute, 2)}:${pad(time.second ?? 0, 2)}`
    : '';
  if (!date) return clock;
  return clock ? `${date}T${clock}` : date;
}

/**
 * How a value compares with a bound: -1 before it, 1 after it, 0 on it (or when either isn't a
 * value). A bound with a date alone compares dates, so a `max` of `"2026-12-31"` takes any time that day.
 * @stable
 */
function compareTemporal(value: string, bound: string): number {
  const a = partsOf(value);
  const b = partsOf(bound);
  if (!a || !b) return 0;
  let left = sortKey(a);
  let right = sortKey(b);
  if (a.date && b.date && (!a.time || !b.time)) {
    left = left.slice(0, 10);
    right = right.slice(0, 10);
  }
  return left < right ? -1 : left > right ? 1 : 0;
}

const hourCycles = new Map<string, HourCycle>();

/**
 * Whether a locale (the runtime's by default) shows a 12 or a 24 hour clock.
 * @stable
 */
function hourCycleOf(locale?: string): HourCycle {
  const key = locale ?? '';
  let cycle = hourCycles.get(key);
  if (!cycle) {
    const { hourCycle } = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions();
    cycle = hourCycle === 'h11' || hourCycle === 'h12' ? 12 : 24;
    hourCycles.set(key, cycle);
  }
  return cycle;
}

/**
 * The times of a day every `stepMinutes`, from `00:00`. Throws a `RangeError` for a step that
 * isn't a positive whole number.
 * @stable
 */
function timeOptions(stepMinutes: number): ISOTime[] {
  if (!Number.isInteger(stepMinutes) || stepMinutes <= 0) {
    throw new RangeError(`Invalid time step: ${stepMinutes}`);
  }
  const options: ISOTime[] = [];
  for (let minutes = 0; minutes < 24 * 60; minutes += stepMinutes) {
    options.push(`${pad(Math.floor(minutes / 60), 2)}:${pad(minutes % 60, 2)}`);
  }
  return options;
}

export {
  compareTemporal,
  dateOf,
  type HourCycle,
  hourCycleOf,
  type ISODateTime,
  type ISOTime,
  isISOTime,
  isoTime,
  partsOf,
  type TimeParts,
  timeOptions,
  timeParts,
  withTime,
};
