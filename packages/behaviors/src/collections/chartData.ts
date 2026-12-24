// Raw rows in, a chart model out: the data utilities a chart calls once. Each is pure, one pass
// over its input (plus a sort of the x values), and never mutates it. Every inference (the x type,
// the order, the labels, how a gap reads) has an option that overrides it.
import { DEV, devWarn } from '#dev';

import { type TimeUnit, timeFloor, timeOffset } from '../geometry/timeScale';
import { formatNumber } from '../text/number';
import {
  type ChartColumn,
  type ChartModel,
  type ChartRow,
  tableModel,
  type XType,
} from './chartModel';

/**
 * A column of the row by key, or a function of the row (and its index).
 * @experimental
 */
export type Accessor<T, V> = (keyof T & string) | ((row: T, index: number) => V);

/**
 * One series: its label (default the key), where its value comes from (default the column named
 * by the key) and its palette tone.
 * @experimental
 */
export interface SeriesDef<T> {
  label?: string;
  value?: Accessor<T, number | null | undefined>;
  tone?: string;
}

/**
 * The series of wide rows: keys (each its own label), or key to label, or key to definition.
 * @experimental
 */
export type SeriesSpec<T> = readonly (keyof T & string)[] | Record<string, string | SeriesDef<T>>;

/**
 * An x value: a category, a number or a time.
 * @experimental
 */
export type XValue = string | number | Date;

/**
 * Formatting every data utility takes.
 * @experimental
 */
export interface ModelFormat {
  /** What the x values are, when not inferred: every x a Date is `time`, a number `number`. */
  xType?: XType;
  /** A column's label; gets a Date for time x. */
  formatX?: (x: XValue) => string;
  /** A value as people read it. Default: the number in the locale. */
  formatValue?: (value: number, rowKey: string) => string;
  /** What a value is (`Attacks`): a cell chart's tooltip and the agent say it. Default `Value`. */
  valueLabel?: string;
  /** Default `en-US`. */
  locale?: string;
  /** Time x reads and buckets in UTC. Default local time. */
  utc?: boolean;
}

/**
 * Top-N: keep the `n` largest rows by `by` (default `total`) and fold the rest into one row,
 * labelled `other` (default `Other`; `false` drops them).
 * @experimental
 */
export interface TopOptions {
  n: number;
  by?: 'total' | 'max' | 'last';
  other?: string | false;
}

/**
 * A bucket's length: a calendar unit, `N seconds|minutes|hours|days`, or ms.
 * @experimental
 */
export type TimeInterval =
  | 'second'
  | 'minute'
  | 'hour'
  | 'day'
  | 'week'
  | 'month'
  | `${number} ${'seconds' | 'minutes' | 'hours' | 'days'}`
  | number;

/** A label, or a label with its tone. */
type LabelSpec = string | { label?: string; tone?: string };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MAX_BUCKETS = 50_000;

/** Where a value comes from: a column of the row by name, or a function of the row. */
type Field<T, V> = string | ((row: T, index: number) => V);

/** The column `key` of a row, unchecked: undefined when the row is not an object. */
const cellOf = (row: unknown, key: string): unknown =>
  typeof row === 'object' && row !== null ? Reflect.get(row, key) : undefined;

/** An x (or a time): a column that holds no string, number or Date reads as its string. */
const readX = <T>(field: Field<T, XValue>, row: T, index: number): XValue => {
  if (typeof field === 'function') return field(row, index);
  const value = cellOf(row, field);
  return typeof value === 'string' || typeof value === 'number' || value instanceof Date
    ? value
    : String(value);
};

/** A key (a category, a y): a column that holds no number reads as its string. */
const readKey = <T>(field: Field<T, string | number>, row: T, index: number): string | number => {
  if (typeof field === 'function') return field(row, index);
  const value = cellOf(row, field);
  return typeof value === 'number' ? value : String(value);
};

/** A value, NaN when missing (null, undefined or NaN), never a zero that hides the gap. */
const readValue = <T>(
  field: Field<T, number | null | undefined>,
  row: T,
  index: number,
): number => {
  const value = typeof field === 'function' ? field(row, index) : cellOf(row, field);
  if (value == null) return Number.NaN;
  return typeof value === 'number' ? value : Number(value);
};

/** The raw x of a column: a Date's time, else the value. */
const rawOf = (x: XValue) => (x instanceof Date ? x.getTime() : x);

/** An ISO date (`2026-03-08`) or date-time (`2026-03-08T14:00`, `…Z`, `…+01:00`). */
const ISO_TIME =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * The ms a time-like value is, or NaN. A date-only string is a local midnight (a UTC one with
 * `utc`), not `Date.parse`'s UTC midnight, so its day never shifts in the reader's zone.
 */
const msOf = (at: Date | number | string, utc = false) => {
  if (at instanceof Date) return at.getTime();
  if (typeof at === 'number') return at;
  const day = DATE_ONLY.exec(at);
  if (!day) return Date.parse(at);
  const [y, m, d] = [Number(day[1]), Number(day[2]) - 1, Number(day[3])];
  return utc ? Date.UTC(y, m, d) : new Date(y, m, d).getTime();
};

/**
 * `time` when every x is a Date or an ISO date string, `number` when every x is a finite number,
 * else `category`.
 */
function inferX(xs: readonly XValue[]): XType {
  if (!xs.length) return 'category';
  if (xs.every(x => x instanceof Date || (typeof x === 'string' && ISO_TIME.test(x)))) {
    return 'time';
  }
  if (xs.every(x => typeof x === 'number' && Number.isFinite(x))) return 'number';
  if (DEV && xs.some(x => x instanceof Date || typeof x === 'number')) {
    devWarn('WDS-B070', 'Chart x values mix types: they read as categories. Pass `xType`.');
  }
  return 'category';
}

const AT_MIDNIGHT = 23 * HOUR;

/** What a set of times' labels show: the clock, a date and the clock, a day, or a month. */
function timeParts(
  times: readonly number[],
  step: number,
  utc: boolean,
): 'time' | 'datetime' | 'day' | 'month' {
  const midnight =
    times.length > 0 &&
    times.every(t => {
      const date = new Date(t);
      return utc
        ? !(date.getUTCHours() || date.getUTCMinutes())
        : !(date.getHours() || date.getMinutes());
    });
  const finite = Number.isFinite(step);
  // A local day is 23 or 25 hours across a daylight-saving change, so a day is 23 hours or more.
  if (midnight || (finite && step >= AT_MIDNIGHT)) {
    return finite && step >= 27 * DAY ? 'month' : 'day';
  }
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const t of times) {
    lo = Math.min(lo, t);
    hi = Math.max(hi, t);
  }
  // Under a day apart: the clock alone repeats once the times span a day, so the date goes in.
  return !finite || hi - lo >= AT_MIDNIGHT ? 'datetime' : 'time';
}

const CLOCK = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const;
const PARTS: Record<ReturnType<typeof timeParts>, Intl.DateTimeFormatOptions> = {
  time: CLOCK,
  datetime: { month: 'short', day: 'numeric', ...CLOCK },
  day: { month: 'short', day: 'numeric' },
  month: { month: 'short', year: 'numeric' },
};

/** The smallest gap between the times; Infinity with fewer than two. */
function smallestGap(times: readonly number[]) {
  let step = Number.POSITIVE_INFINITY;
  let previous: number | undefined;
  for (const time of times) {
    if (previous !== undefined) {
      const gap = Math.abs(time - previous);
      if (gap > 0 && gap < step) step = gap;
    }
    previous = time;
  }
  return step;
}

const formatter = (parts: keyof typeof PARTS, options: { utc?: boolean; locale?: string }) =>
  new Intl.DateTimeFormat(options.locale ?? 'en-US', {
    ...PARTS[parts],
    ...(options.utc ? { timeZone: 'UTC' } : {}),
  });

/**
 * A label for a time of a set, by what the times are: a day (`Mar 8`) when they are all midnights
 * or a day or more apart, a month (`Mar 2026`) when 27 days or more apart, else the clock
 * (`14:00`), with the date (`Mar 8, 14:00`) when they span a day or more or there is one time.
 * `step` is the gap between them when known (a bucket's interval); else the smallest gap.
 * @experimental
 */
export function timeLabeller(
  times: readonly number[],
  options: { utc?: boolean; locale?: string; step?: number } = {},
): (ms: number) => string {
  const format = formatter(
    timeParts(times, options.step ?? smallestGap(times), !!options.utc),
    options,
  );
  return ms => format.format(ms);
}

/**
 * Axis tick labels: as `timeLabeller` labels the ticks, except that ticks under a day apart over
 * a span of days read the clock, a midnight the day instead (`Mar 9`), so labels stay short.
 * @experimental
 */
export function timeTickLabels(
  ticks: readonly number[],
  options: { utc?: boolean; locale?: string } = {},
): string[] {
  const utc = !!options.utc;
  const parts = timeParts(ticks, smallestGap(ticks), utc);
  if (parts !== 'datetime' || ticks.length < 2) {
    const format = formatter(parts, options);
    return ticks.map(t => format.format(t));
  }
  const clock = formatter('time', options);
  const day = formatter('day', options);
  return ticks.map(t => {
    const date = new Date(t);
    const midnight = utc
      ? !(date.getUTCHours() || date.getUTCMinutes())
      : !(date.getHours() || date.getMinutes());
    return (midnight ? day : clock).format(t);
  });
}

/**
 * The columns of the x values: unique, sorted for time and numbers unless `sort` is false. Time x
 * (Dates, ms or time strings) is keyed by its ms; a time that doesn't parse is left out.
 */
function columnsOf(
  xs: readonly XValue[],
  format: ModelFormat,
  options: { sort?: boolean; order?: readonly XValue[] } = {},
) {
  const xType = format.xType ?? inferX(xs);
  const norm = (x: XValue) => (xType === 'time' ? msOf(x, !!format.utc) : rawOf(x));
  const unique = new Map<string, string | number>();
  let invalid = false;
  for (const x of options.order ?? xs) {
    const raw = norm(x);
    if (typeof raw === 'number' && Number.isNaN(raw) && xType === 'time') invalid = true;
    else unique.set(String(raw), raw);
  }
  if (DEV && invalid) devWarn('WDS-B070', 'Some chart x values are not times: they are left out.');
  const values = [...unique.values()];
  if (!options.order && options.sort !== false && xType !== 'category') {
    values.sort((a, b) => Number(a) - Number(b));
  }
  const locale = format.locale ?? 'en-US';
  const time =
    xType === 'time' && !format.formatX
      ? timeLabeller(values.map(Number), { utc: format.utc, locale })
      : null;
  const label = (raw: string | number) => {
    if (format.formatX) return format.formatX(xType === 'time' ? new Date(Number(raw)) : raw);
    if (time) return time(Number(raw));
    if (xType === 'number') return formatNumber(Number(raw), locale);
    return String(raw);
  };
  const columns: ChartColumn[] = values.map(raw => ({ key: String(raw), label: label(raw), raw }));
  const index = new Map(columns.map((column, i) => [column.key, i]));
  return { columns, xType, at: (x: XValue) => index.get(String(norm(x))) };
}

/** The model's value formatter: the option, else the number in the locale. */
const valueFormatter =
  (format: ModelFormat, rows: readonly ChartRow[]) =>
  (value: number, row: number): string =>
    format.formatValue
      ? format.formatValue(value, rows[row]?.key ?? '')
      : formatNumber(value, format.locale ?? 'en-US');

/** A row from a key and its label spec. */
const rowOf = (key: string, spec?: LabelSpec): ChartRow => {
  const label = typeof spec === 'string' ? spec : (spec?.label ?? key);
  const tone = typeof spec === 'object' ? spec.tone : undefined;
  return tone ? { key, label, tone } : { key, label };
};

/** Adds `value` into `values[at]`, a missing cell starting from it. */
const addInto = (values: Float64Array, at: number, value: number) => {
  const current = values[at] ?? Number.NaN;
  values[at] = Number.isNaN(current) ? value : current + value;
};

/** Categories summed per column, ordered and filled, as a series model. */
function categoryModel(
  sums: Map<string, Float64Array>,
  columns: readonly ChartColumn[],
  options: ModelFormat & {
    labels?: Record<string, LabelSpec>;
    order?: 'total' | 'first-seen' | readonly string[];
    fill: number | null;
    top?: number | TopOptions;
    xType: XType;
  },
): ChartModel {
  const total = (key: string) => {
    let sum = 0;
    for (const v of sums.get(key) ?? []) if (!Number.isNaN(v)) sum += v;
    return sum;
  };
  let keys = [...sums.keys()];
  const { order = 'total' } = options;
  if (order === 'total') {
    keys = keys
      .map(k => [k, total(k)] as const)
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k);
  } else if (order !== 'first-seen') {
    keys = [...order.filter(k => sums.has(k)), ...keys.filter(k => !order.includes(k))];
  }
  const width = columns.length;
  const values = new Float64Array(keys.length * width);
  keys.forEach((key, row) => {
    const sum = sums.get(key);
    if (!sum) throw new Error(`categoryModel: no sums for the row ${key}`);
    for (let c = 0; c < width; c++) {
      const v = sum[c] ?? Number.NaN;
      values[row * width + c] = Number.isNaN(v) ? (options.fill ?? Number.NaN) : v;
    }
  });
  const rows = keys.map(key => rowOf(key, options.labels?.[key]));
  const model = tableModel({
    shape: 'series',
    rows,
    columns,
    values,
    formatValue: valueFormatter(options, rows),
    xType: options.xType,
    utc: options.utc,
    valueLabel: options.valueLabel,
    locale: options.locale,
  });
  const { top } = options;
  if (top === undefined) return model;
  const spec = typeof top === 'number' ? { n: top } : top;
  return topN(model, spec.n, spec);
}

/**
 * Wide rows (one a x, one column a series) as a series model. `rowsToSeries(data, { x: 'hour',
 * series: { attacks: 'Attacks', blocked: { label: 'Blocked', tone: 'green' } } })`. Time and
 * number x are sorted (`sort: false` keeps the input order); a duplicate x keeps the last row.
 * @experimental
 */
export function rowsToSeries<T>(
  rows: readonly T[],
  options: ModelFormat & { x: Accessor<T, XValue>; series: SeriesSpec<T>; sort?: boolean },
): ChartModel {
  const spec = options.series;
  const defs: {
    key: string;
    label: string;
    tone?: string;
    value: Field<T, number | null | undefined>;
  }[] = Array.isArray(spec)
    ? spec.map(key => ({ key, label: key, value: key }))
    : Object.entries(spec).map(([key, def]) =>
        typeof def === 'string'
          ? { key, label: def, value: key }
          : { key, label: def.label ?? key, tone: def.tone, value: def.value ?? key },
      );
  const xs = rows.map((row, i) => readX(options.x, row, i));
  const { columns, xType, at } = columnsOf(xs, options, { sort: options.sort });
  if (DEV && columns.length < xs.filter(x => at(x) !== undefined).length) {
    devWarn('WDS-B070', 'Two wide chart rows share an x: the last one wins. Aggregate them first.');
  }
  const width = columns.length;
  const values = new Float64Array(defs.length * width).fill(Number.NaN);
  const data: unknown[] = [];
  const columnOf = xs.map(x => at(x));
  rows.forEach((row, i) => {
    const column = columnOf[i];
    if (column === undefined) return;
    defs.forEach((def, r) => {
      values[r * width + column] = readValue(def.value, row, i);
      data[r * width + column] = row;
    });
  });
  const chartRows = defs.map(({ key, label, tone }) =>
    tone ? { key, label, tone } : { key, label },
  );
  return tableModel({
    shape: 'series',
    rows: chartRows,
    columns,
    values,
    data,
    formatValue: valueFormatter(options, chartRows),
    xType,
    utc: options.utc,
    valueLabel: options.valueLabel,
    locale: options.locale,
  });
}

/**
 * Long rows (one a x and category) as a series model: a series a distinct `by`, its value the sum
 * of `value` at each x (a count of rows without `value`). Series run by total, largest first; an
 * absent pair reads `fill` (0 when counting, else missing); `top` keeps the largest.
 * @experimental
 */
export function pivotSeries<T>(
  rows: readonly T[],
  options: ModelFormat & {
    x: Accessor<T, XValue>;
    by: Accessor<T, string>;
    value?: Accessor<T, number | null | undefined>;
    labels?: Record<string, LabelSpec>;
    order?: 'total' | 'first-seen' | readonly string[];
    fill?: number | null;
    top?: number | TopOptions;
  },
): ChartModel {
  const xs = rows.map((row, i) => readX(options.x, row, i));
  const { columns, xType, at } = columnsOf(xs, options);
  const sums = new Map<string, Float64Array>();
  const columnOf = xs.map(x => at(x));
  rows.forEach((row, i) => {
    const column = columnOf[i];
    if (column === undefined) return;
    const key = String(readKey(options.by, row, i));
    let sum = sums.get(key);
    if (!sum) sums.set(key, (sum = new Float64Array(columns.length).fill(Number.NaN)));
    const value = options.value ? readValue(options.value, row, i) : 1;
    if (!Number.isNaN(value)) addInto(sum, column, value);
  });
  const fill = options.fill !== undefined ? options.fill : options.value ? null : 0;
  return categoryModel(sums, columns, { ...options, fill, xType });
}

const TIME_UNITS = {
  second: true,
  minute: true,
  hour: true,
  day: true,
  week: true,
  month: true,
  year: true,
} satisfies Record<TimeUnit, true>;

const isTimeUnit = (value: string): value is TimeUnit => Object.hasOwn(TIME_UNITS, value);

/** A bucket interval as a unit and a count of it. */
function intervalOf(every: TimeInterval): { unit: TimeUnit; count: number } | { ms: number } {
  if (typeof every === 'number') return { ms: every };
  const match = /^(\d+(?:\.\d+)?) (second|minute|hour|day)s$/.exec(every);
  if (!match) {
    if (isTimeUnit(every)) return { unit: every, count: 1 };
    throw new RangeError(
      `bucketByTime: every ${every} is not an interval. Use like \`5 minutes\`.`,
    );
  }
  const count = Number(match[1]);
  const unit = match[2];
  // Whole days step by the calendar; a part of a day (`0.5 days`) by elapsed time.
  if (unit === 'day') return Number.isInteger(count) ? { unit: 'day', count } : { ms: count * DAY };
  return { ms: count * (unit === 'hour' ? HOUR : unit === 'minute' ? MINUTE : 1000) };
}

/**
 * Raw events (one row an event) counted, or `value` summed, per time bucket: a column a bucket
 * from the first event (floored to `every`) to the last, empty buckets reading `fill` (default 0).
 * `every` is a calendar unit (`day`, `week` from Sunday, `month`: a local day stays at midnight
 * across a daylight-saving change), `N minutes|hours|days`, or ms. Fixed intervals (seconds,
 * minutes, hours, ms) step by elapsed time from a bucket aligned in the first event's zone offset,
 * so after a daylight-saving change `6 hours` buckets start an hour off the local clock. `by`
 * makes a series a category. More than 50 000 buckets throws: an `every` too small for the span.
 * @experimental
 */
export function bucketByTime<T>(
  events: readonly T[],
  options: ModelFormat & {
    at: Accessor<T, Date | number | string>;
    every: TimeInterval;
    value?: Accessor<T, number | null | undefined>;
    by?: Accessor<T, string>;
    label?: string;
    labels?: Record<string, LabelSpec>;
    from?: Date | number;
    to?: Date | number;
    fill?: number | null;
    top?: number | TopOptions;
  },
): ChartModel {
  const utc = !!options.utc;
  const times = events.map((event, i) => msOf(readX(options.at, event, i), utc));
  if (DEV && times.some(Number.isNaN)) {
    devWarn('WDS-B070', 'Some chart events have no valid time: they are left out.');
  }
  let lo = options.from === undefined ? Number.POSITIVE_INFINITY : msOf(options.from, utc);
  let hi = options.to === undefined ? Number.NEGATIVE_INFINITY : msOf(options.to, utc);
  for (const t of times) {
    if (Number.isNaN(t)) continue;
    if (options.from === undefined && t < lo) lo = t;
    if (options.to === undefined && t > hi) hi = t;
  }
  const interval = intervalOf(options.every);
  const starts: number[] = [];
  if (lo <= hi) {
    // A fixed interval floors by elapsed time from the epoch, shifted into local time.
    const shift = (ms: number) => (utc ? 0 : -new Date(ms).getTimezoneOffset() * MINUTE);
    const first =
      'ms' in interval
        ? Math.floor((lo + shift(lo)) / interval.ms) * interval.ms - shift(lo)
        : timeFloor(lo, interval.unit, utc);
    const expected = 'ms' in interval ? (hi - first) / interval.ms : 0;
    for (let t = first; t <= hi;) {
      if (starts.length >= MAX_BUCKETS || expected > MAX_BUCKETS) {
        throw new RangeError(
          `bucketByTime: every ${String(options.every)} over ${new Date(lo).toISOString()} to ${new Date(hi).toISOString()} makes more than ${MAX_BUCKETS} buckets. Pick a longer interval.`,
        );
      }
      starts.push(t);
      t = 'ms' in interval ? t + interval.ms : timeOffset(t, interval.unit, interval.count, utc);
    }
  }
  // The interval is known, so one bucket still labels as its interval does.
  const step =
    'ms' in interval
      ? interval.ms
      : timeOffset(starts[0] ?? 0, interval.unit, interval.count, utc) - (starts[0] ?? 0);
  const { formatX } = options;
  const time = formatX
    ? (ms: number) => formatX(new Date(ms))
    : timeLabeller(starts, { utc, locale: options.locale, step });
  const columns = starts.map(ms => ({ key: String(ms), label: time(ms), raw: ms }));
  const sums = new Map<string, Float64Array>();
  const single = options.label ?? 'Events';
  if (!options.by) sums.set('events', new Float64Array(starts.length).fill(Number.NaN));
  events.forEach((event, i) => {
    const t = times[i] ?? Number.NaN;
    if (Number.isNaN(t) || t < (starts[0] ?? 0) || t > hi) return;
    // The last start at or before t: a binary search, calendar buckets being uneven.
    let a = 0;
    let b = starts.length - 1;
    while (a < b) {
      const mid = (a + b + 1) >> 1;
      if ((starts[mid] ?? Number.NaN) <= t) a = mid;
      else b = mid - 1;
    }
    const key = options.by ? String(readKey(options.by, event, i)) : 'events';
    let sum = sums.get(key);
    if (!sum) sums.set(key, (sum = new Float64Array(starts.length).fill(Number.NaN)));
    const value = options.value ? readValue(options.value, event, i) : 1;
    if (!Number.isNaN(value)) addInto(sum, a, value);
  });
  const labels = options.by ? options.labels : { events: single, ...options.labels };
  const fill = options.fill === undefined ? 0 : options.fill;
  return categoryModel(sums, columns, { ...options, labels, fill, xType: 'time', utc });
}

/**
 * Rows of (x, y, value) as a cell model, a heatmap's or a matrix's: a row a distinct `y` (first
 * seen, or `yOrder`), a column a distinct `x` (time and numbers sorted, or `xOrder`), the value
 * the sum of `value` in the cell (a count of rows without `value`). An absent cell is missing
 * unless `fill` says what it reads.
 * @experimental
 */
export function rowsToMatrix<T>(
  rows: readonly T[],
  options: ModelFormat & {
    x: Accessor<T, XValue>;
    y: Accessor<T, string | number>;
    value?: Accessor<T, number | null | undefined>;
    xOrder?: readonly XValue[];
    yOrder?: readonly (string | number)[];
    formatY?: (y: string | number) => string;
    fill?: number | null;
  },
): ChartModel {
  const xs = rows.map((row, i) => readX(options.x, row, i));
  const ys = rows.map((row, i) => readKey(options.y, row, i));
  const { columns, xType, at } = columnsOf(xs, options, { order: options.xOrder });
  const yKeys = [...new Set(options.yOrder ?? ys)];
  const yIndex = new Map(yKeys.map((y, i) => [String(y), i]));
  const width = columns.length;
  const values = new Float64Array(yKeys.length * width).fill(Number.NaN);
  const data: unknown[] = [];
  const columnOf = xs.map(x => at(x));
  rows.forEach((row, i) => {
    const column = columnOf[i];
    const r = yIndex.get(String(ys[i]));
    if (column === undefined || r === undefined) return;
    const value = options.value ? readValue(options.value, row, i) : 1;
    if (Number.isNaN(value)) return;
    addInto(values, r * width + column, value);
    data[r * width + column] = row;
  });
  if (options.fill != null) {
    const fill = options.fill;
    values.forEach((v, i) => {
      if (Number.isNaN(v)) values[i] = fill;
    });
  }
  const chartRows = yKeys.map(y => ({
    key: String(y),
    label: options.formatY?.(y) ?? String(y),
  }));
  return tableModel({
    shape: 'cells',
    rows: chartRows,
    columns,
    values,
    data,
    formatValue: valueFormatter(options, chartRows),
    xType,
    utc: options.utc,
    valueLabel: options.valueLabel,
    locale: options.locale,
  });
}

/**
 * The model with only its `n` largest rows (or columns, `axis: 'columns'`) by `by` (default the
 * total), the rest folded into one `Other` row (`other: false` drops them). Other's value at a
 * column is the sum of the folded ones, missing when all of them are; its tone is `slate`.
 * @experimental
 */
export function topN(
  model: ChartModel,
  n: number,
  options: Omit<TopOptions, 'n'> & { axis?: 'rows' | 'columns' } = {},
): ChartModel {
  const { by = 'total', other = 'Other', axis = 'rows' } = options;
  const columnsAxis = axis === 'columns';
  const lines = columnsAxis ? model.columns.length : model.rows.length;
  const across = columnsAxis ? model.rows.length : model.columns.length;
  if (lines <= n) return model;
  const at = (line: number, i: number) =>
    columnsAxis ? model.value(i, line) : model.value(line, i);
  const score = (line: number) => {
    let total = 0;
    let max = Number.NEGATIVE_INFINITY;
    let last = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < across; i++) {
      const v = at(line, i);
      if (v === null) continue;
      total += v;
      max = Math.max(max, v);
      last = v;
    }
    return by === 'max' ? max : by === 'last' ? last : total;
  };
  const ranked = Array.from({ length: lines }, (_, i) => i).sort((a, b) => score(b) - score(a));
  const keep = new Set(ranked.slice(0, Math.max(0, n)));
  const kept = Array.from({ length: lines }, (_, i) => i).filter(i => keep.has(i));
  const folded = Array.from({ length: lines }, (_, i) => i).filter(i => !keep.has(i));
  const lineCount = kept.length + (other === false ? 0 : 1);
  const sumFolded = (i: number) => {
    let sum = Number.NaN;
    for (const line of folded) {
      const v = at(line, i);
      if (v !== null) sum = Number.isNaN(sum) ? v : sum + v;
    }
    return sum;
  };
  const taken = new Set((columnsAxis ? model.columns : model.rows).map(l => l.key));
  let otherKey = 'other';
  for (let i = 1; taken.has(otherKey); i++) otherKey = `other-${i}`;
  const cellValue = (line: number, i: number) => {
    const source = kept[line];
    if (source === undefined) return sumFolded(i);
    return at(source, i) ?? Number.NaN;
  };
  const width = columnsAxis ? lineCount : model.columns.length;
  const height = columnsAxis ? model.rows.length : lineCount;
  const values = new Float64Array(width * height);
  const data: unknown[] = [];
  for (let line = 0; line < lineCount; line++) {
    for (let i = 0; i < across; i++) {
      const cell = columnsAxis ? i * width + line : line * width + i;
      values[cell] = cellValue(line, i);
      const source = kept[line];
      if (source !== undefined) {
        data[cell] = columnsAxis ? model.datum(i, source) : model.datum(source, i);
      }
    }
  }
  const label = other === false ? '' : other;
  const rows = columnsAxis
    ? model.rows
    : [
        ...kept.flatMap(i => model.rows[i] ?? []),
        ...(other === false ? [] : [{ key: otherKey, label, tone: 'slate' }]),
      ];
  const columns = columnsAxis
    ? [
        ...kept.flatMap(i => model.columns[i] ?? []),
        ...(other === false ? [] : [{ key: otherKey, label, raw: otherKey }]),
      ]
    : model.columns;
  // The folded row formats as the first row did: a model's formatter takes a row index.
  const sourceRow = (row: number) => (columnsAxis ? row : (kept[row] ?? kept[0] ?? 0));
  return tableModel({
    shape: model.shape,
    rows,
    columns,
    values,
    data,
    formatValue: (value, row) => model.formatValue(value, sourceRow(row)),
    xType: columnsAxis ? 'category' : model.xType,
    utc: model.utc,
    valueLabel: model.valueLabel,
    locale: model.locale,
  });
}
