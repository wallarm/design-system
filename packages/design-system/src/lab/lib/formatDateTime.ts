// Date-fns-free twin of DS `utils/formatDateTime.ts` and the pure formatters of
// `components/Chart/lib/timeFormatters.tsx` (R178). Same names, signatures and output, so
// the swap is an import path. Behavior source: date-fns 4.4.0 `format` and `differenceIn*`
// (recon date-core.md §3.4); a parity test runs the DS functions as the oracle.
// No `Intl`: English months come from a fixed array (`en-GB` writes `Sept`), so no formatter is
// cached with a default zone.
import type { DateOrder } from '../../components/DateFormatProvider/context';

export type DateInputLike = Date | number | string;

/** App-level date preferences, as `DateFormatProvider` models them (= DS `utils/formatDateTime`). */
export interface DateTimeFormatOptions {
  order?: DateOrder;
  hourCycle?: 12 | 24;
}

export type ChartTimeOrder = DateOrder;

export type ChartHourCycle = 12 | 24;

export interface ChartTimeFormatterOptions {
  order?: ChartTimeOrder;
  hourCycle?: ChartHourCycle;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

const isValid = (date: Date): boolean => !Number.isNaN(+date);
const pad = (n: number, width = 2): string => String(n).padStart(width, '0');

/** The date-fns `format` tokens the DS patterns use: `yyyy MMM d HH hh h mm ss a`. */
const format = (date: Date, pattern: string): string =>
  pattern.replace(/yyyy|MMM|HH|hh|mm|ss|d|h|a/g, token => {
    const hours = date.getHours();
    switch (token) {
      case 'yyyy':
        return pad(date.getFullYear(), 4);
      case 'MMM':
        return MONTHS[date.getMonth()] ?? '';
      case 'd':
        return String(date.getDate());
      case 'HH':
        return pad(hours);
      case 'hh':
        return pad(hours % 12 || 12);
      case 'h':
        return String(hours % 12 || 12);
      case 'mm':
        return pad(date.getMinutes());
      case 'ss':
        return pad(date.getSeconds());
      default:
        return hours < 12 ? 'AM' : 'PM';
    }
  });

/**
 * An instant from a consumer value. A date-only `YYYY-MM-DD` is a calendar day, so it reads as
 * local midnight (OB-D4 fix: `new Date('2026-01-05')` is UTC midnight, the previous day west of
 * UTC); an impossible day is an invalid date (OB-D10 fix: DS rolled it over), as date-fns `parseISO`.
 * Anything else is `new Date`.
 */
export const toInstant = (value: DateInputLike): Date => {
  if (value instanceof Date) return value;
  const match = typeof value === 'string' ? DATE_ONLY.exec(value) : null;
  if (!match) return new Date(value);
  const [, y, m, d] = match.map(Number);
  if (y === undefined || m === undefined || d === undefined) return new Date(Number.NaN);
  const date = new Date(0);
  date.setFullYear(y, m - 1, d); // `setFullYear` keeps years under 100
  date.setHours(0, 0, 0, 0);
  return date.getMonth() === m - 1 && date.getDate() === d ? date : new Date(Number.NaN);
};

const trunc = (n: number): number => Math.trunc(n) || 0; // no negative zero

/** Local calendar fields compared in order; date-fns `compareLocalAsc`. */
const compareLocal = (a: Date, b: Date): number =>
  Math.sign(
    a.getFullYear() - b.getFullYear() ||
      a.getMonth() - b.getMonth() ||
      a.getDate() - b.getDate() ||
      a.getHours() - b.getHours() ||
      a.getMinutes() - b.getMinutes() ||
      a.getSeconds() - b.getSeconds() ||
      a.getMilliseconds() - b.getMilliseconds(),
  );

const calendarDays = (a: Date, b: Date): number =>
  Math.round(
    (Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) -
      Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) /
      86_400_000,
  );

/** Full days between two instants; date-fns `differenceInDays` (local calendar, DST-safe). */
export const elapsedDays = (later: Date, earlier: Date): number => {
  const sign = compareLocal(later, earlier);
  const difference = Math.abs(calendarDays(later, earlier));
  const moved = new Date(later);
  moved.setDate(moved.getDate() - sign * difference);
  return trunc(sign * (difference - Number(compareLocal(moved, earlier) === -sign)));
};

/** Full months; date-fns `differenceInMonths` (the Feb > 27 and last-day-of-month rules). */
export const elapsedMonths = (later: Date, earlier: Date): number => {
  const sign = Math.sign(+later - +earlier);
  const difference = Math.abs(
    (later.getFullYear() - earlier.getFullYear()) * 12 + later.getMonth() - earlier.getMonth(),
  );
  if (difference < 1) return 0;
  const moved = new Date(later);
  if (moved.getMonth() === 1 && moved.getDate() > 27) moved.setDate(30);
  moved.setMonth(moved.getMonth() - sign * difference);
  let notFull = Math.sign(+moved - +earlier) === -sign;
  const lastDayOfMonth =
    later.getDate() ===
    new Date(Date.UTC(later.getFullYear(), later.getMonth() + 1, 0)).getUTCDate();
  if (lastDayOfMonth && difference === 1 && +later > +earlier) notFull = false;
  return trunc(sign * (difference - Number(notFull)));
};

/** Full years; date-fns `differenceInYears` (both dates moved to 1584 to compare the rest). */
export const elapsedYears = (later: Date, earlier: Date): number => {
  const sign = Math.sign(+later - +earlier);
  const difference = Math.abs(later.getFullYear() - earlier.getFullYear());
  const a = new Date(later);
  const b = new Date(earlier);
  a.setFullYear(1584);
  b.setFullYear(1584);
  return trunc(sign * (difference - Number(Math.sign(+a - +b) === -sign)));
};

/** `d MMM` / `MMM d`, per the app's segment order. */
const dayMonth = (order: DateOrder | undefined): string =>
  order === 'month-first' ? 'MMM d' : 'd MMM';

/** `d MMM, yyyy` / `MMM d, yyyy`. The year stays last in both orders. */
const dayMonthYear = (order: DateOrder | undefined): string => `${dayMonth(order)}, yyyy`;

/** 24-hour `HH:mm[:ss]`, or 12-hour `hh:mm[:ss] a`. */
const timePattern = (hourCycle: 12 | 24 | undefined, showSeconds: boolean): string => {
  const seconds = showSeconds ? ':ss' : '';
  return hourCycle === 12 ? `hh:mm${seconds} a` : `HH:mm${seconds}`;
};

/**
 * Relative time for table cells (DS ladder): `Just now` (future too), `N min ago`, `N hours ago`,
 * `Yesterday, HH:mm` (24–47 h), `N days ago`, `1 week ago`, `N weeks ago`, `N months ago`
 * (28–149 days), `d MMM` under a year (OB-D9: no year even across a new year), then `d MMM, yyyy`.
 */
export const formatRelativeTime = (
  date: Date,
  now: Date = new Date(),
  options: DateTimeFormatOptions = {},
): string => {
  if (!isValid(date)) return '—';

  const ms = +now - +date;
  if (ms < 60_000) return 'Just now';

  const minutes = trunc(ms / 60_000);
  if (minutes < 60) return `${minutes} min ago`;

  const hours = trunc(ms / 3_600_000);
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;

  const days = elapsedDays(now, date);
  if (days < 2) return `Yesterday, ${format(date, timePattern(options.hourCycle, false))}`;
  if (days < 7) return `${days} days ago`;
  if (days < 14) return '1 week ago';
  if (days < 28) return `${trunc(days / 7)} weeks ago`;

  // OB-D5 fix: 28–30 days inside one calendar month have 0 full months; floor at `1 month ago`.
  const months = elapsedMonths(now, date);
  if (days < 150) return months <= 1 ? '1 month ago' : `${months} months ago`;

  if (elapsedYears(now, date) < 1) return format(date, dayMonth(options.order));

  return format(date, dayMonthYear(options.order));
};

/** Compact relative time (the notification inbox): `now`, `3m`, `2h`, `5d`, `1w`, then the date. */
export const formatCompactRelativeTime = (
  date: Date,
  now: Date = new Date(),
  options: DateTimeFormatOptions = {},
): string => {
  if (!isValid(date)) return '—';

  const ms = +now - +date;
  const minutes = trunc(ms / 60_000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;

  const hours = trunc(ms / 3_600_000);
  if (hours < 24) return `${hours}h`;

  const days = elapsedDays(now, date);
  if (days < 7) return `${days}d`;
  if (days < 28) return `${trunc(days / 7)}w`;

  return formatAbsoluteDate(date, now, options);
};

/** Absolute time for tooltips: `11 Feb, 2026 14:32:07 GMT+2`. */
export const formatAbsoluteTime = (
  date: Date,
  options: DateTimeFormatOptions & { showSeconds?: boolean } = {},
): string => {
  if (!isValid(date)) return '—';
  const { showSeconds = true } = options;
  const formatted = format(
    date,
    `${dayMonthYear(options.order)} ${timePattern(options.hourCycle, showSeconds)}`,
  );
  return `${formatted} ${formatTimezone(date)}`;
};

/** Short absolute date for cells: `11 Feb, 2026`, no year in the current calendar year. */
export const formatAbsoluteDate = (
  date: Date,
  now: Date = new Date(),
  options: DateTimeFormatOptions = {},
): string => {
  if (!isValid(date)) return '—';
  if (date.getFullYear() === now.getFullYear()) return format(date, dayMonth(options.order));
  return format(date, dayMonthYear(options.order));
};

/** The time portion for cells: `14:32 GMT+2`. */
export const formatTimeOnly = (date: Date, options: DateTimeFormatOptions = {}): string => {
  if (!isValid(date)) return '—';
  return `${format(date, timePattern(options.hourCycle, false))} ${formatTimezone(date)}`;
};

/** `UTC`, `GMT+2`, `GMT+5:30`. */
export const formatTimezone = (date: Date): string => {
  const offset = -date.getTimezoneOffset();
  if (offset === 0) return 'UTC';
  const sign = offset > 0 ? '+' : '-';
  const hours = Math.floor(Math.abs(offset) / 60);
  const minutes = Math.abs(offset) % 60;
  return minutes === 0 ? `GMT${sign}${hours}` : `GMT${sign}${hours}:${pad(minutes)}`;
};

const toDate = (value: unknown): Date | null => {
  if (value instanceof Date) return isValid(value) ? value : null;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const date = toInstant(value);
  return isValid(date) ? date : null;
};

const chartDatePattern = (order: ChartTimeOrder, withYear: boolean): string =>
  withYear ? dayMonthYear(order) : dayMonth(order);

// Charts write 12 h unpadded (`h:mm a`), FormatDateTime padded (`hh:mm a`): DS inconsistency, copied.
const chartTimePattern = (hourCycle: ChartHourCycle, withSeconds: boolean): string => {
  if (hourCycle === 12) return withSeconds ? 'h:mm:ss a' : 'h:mm a';
  return withSeconds ? 'HH:mm:ss' : 'HH:mm';
};

/** `14:32` (24h) / `2:32 PM` (12h). Empty string for invalid input. */
export const formatChartHour = (
  value: unknown,
  options: { hourCycle?: ChartHourCycle } = {},
): string => {
  const date = toDate(value);
  return date ? format(date, chartTimePattern(options.hourCycle ?? 24, false)) : '';
};

/** `24 Jan` / `Jan 24`; `withYear` adds `, 2026`. */
export const formatChartDate = (
  value: unknown,
  options: { order?: ChartTimeOrder; withYear?: boolean } = {},
): string => {
  const date = toDate(value);
  if (!date) return '';
  return format(date, chartDatePattern(options.order ?? 'day-first', options.withYear ?? false));
};

/** Combined `24 Jan 14:32`. Respects both `order` and `hourCycle`. */
export const formatChartDateTime = (
  value: unknown,
  options: ChartTimeFormatterOptions = {},
): string => {
  const date = toDate(value);
  if (!date) return '';
  const { order = 'day-first', hourCycle = 24 } = options;
  return format(date, `${chartDatePattern(order, false)} ${chartTimePattern(hourCycle, false)}`);
};

/** `GMT±N` / `UTC`. */
export const formatChartTimezone = (value: unknown): string => {
  const date = toDate(value);
  return date ? formatTimezone(date) : '';
};
