// Instants and local wall-clock date-times, through `Intl` only.
import { dateParts, type ISODate } from './plainDate';
import { type ISODateTime, timeParts } from './time';

const formatters = new Map<string, Intl.DateTimeFormat>();

// Cached for an explicit zone only: a default-zone `Intl` formatter fixes the zone it was built
// in and would ignore a later `process.env.TZ` (or system zone) change.
function formatter(timeZone: string | undefined) {
  let built = timeZone === undefined ? undefined : formatters.get(timeZone);
  if (!built) {
    // Pinned to a locale, calendar and digits whose parts read as ISO fields.
    built = new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    if (timeZone !== undefined) formatters.set(timeZone, built);
  }
  return built;
}

/**
 * The wall clock an instant shows in a zone (the runtime's by default), `YYYY-MM-DDTHH:mm:ss`.
 * @stable
 */
function toLocalDateTime(instant: Date | number | string, timeZone?: string): ISODateTime {
  const parts = formatter(timeZone).formatToParts(new Date(instant));
  const read = (type: string) => parts.find(part => part.type === type)?.value ?? '';
  return `${read('year').padStart(4, '0')}-${read('month')}-${read('day')}T${read('hour')}:${read('minute')}:${read('second')}`;
}

/**
 * The instant a local date or date-time names in the runtime zone. A time that a spring DST gap
 * skips moves forward; a time an autumn overlap repeats takes the first occurrence. Throws a
 * `RangeError` on a value that isn't a real date or date-time.
 * @stable
 */
function fromLocalDateTime(value: ISODate | ISODateTime): Date {
  const [datePart = '', timePart] = value.split('T');
  const date = dateParts(datePart);
  const time = timePart === undefined ? { hour: 0, minute: 0 } : timeParts(timePart);
  if (!date || !time) throw new RangeError(`Invalid date-time: ${value}`);
  // ponytail: runtime zone only; a zone parameter (offset iteration) when a zoned caller appears.
  // `new Date(y, …)` maps years 0-99 to 1900-1999, so the fields go in through the setters.
  const d = new Date(2000, 0, 1);
  d.setFullYear(date.year, date.month - 1, date.day);
  d.setHours(time.hour, time.minute, time.second ?? 0, 0);
  return d;
}

export { fromLocalDateTime, toLocalDateTime };
