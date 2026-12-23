// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Dates and times as segments: which a locale shows, in what order, and what typing, arrow keys and
// clearing do to them. Values are the strings native inputs submit: `YYYY-MM-DD`,
// `YYYY-MM-DDTHH:mm[:ss]` and `HH:mm[:ss]`.
//
// Modified: the keys follow the DS oracle (recon date-input.md §2.1–§2.3), each a test row of
// `dateInputModel.test.ts`: a day is bounded by 31 while typing and stepping and held until blur,
// where `constrainFields` (UI SDK `clampDay`, renamed) fits it to its month; auto-advance, page
// steps and rounding, the empty-segment start, Home/End on a 12 hour clock, Backspace = Delete on
// the shown text and AM/PM letters follow the oracle; `removeDigit` and `startFields` are new;
// `boundsOf` returns `{ min, max }`; segments carry `placeholder` text instead of `empty` / `label`
// / `key`; `HourCycle`, `hourCycleOf`, `dateOf` and `compareTemporal` live in `date/time.ts`.
import { fieldPlaceholder } from '../../date/parse';
import { daysInMonth, type ISODate, isoDate } from '../../date/plainDate';
import { compareTemporal, type HourCycle, partsOf, withTime } from '../../date/time';

/**
 * What a segment holds. A `"literal"` is the text between segments, like a slash.
 * @stable
 */
export type DateInputSegmentType =
  | 'era'
  | 'year'
  | 'month'
  | 'day'
  | 'hour'
  | 'minute'
  | 'second'
  | 'dayPeriod'
  | 'literal';

/**
 * The smallest unit an input shows. `"day"` shows a date alone, and a time unit adds the time down to it.
 * @stable
 */
export type DateInputGranularity = 'day' | 'hour' | 'minute' | 'second';

/**
 * A segment someone types in.
 * @stable
 */
export type EditableType = Exclude<DateInputSegmentType, 'literal' | 'era'>;
/** @experimental */
export type Kind = 'date' | 'time';
/**
 * What each segment holds: a number, AM 0 / PM 1 for `dayPeriod`, or `null` while empty.
 * @experimental
 */
export type Fields = Record<EditableType, number | null>;
/** @stable */
export type LayoutItem = { type: DateInputSegmentType; text: string };
/** The digits typed into a segment that may still take another. */
export type Buffer = { type: EditableType; text: string } | null;
/** @stable */
export type Format = {
  kind: Kind;
  granularity: DateInputGranularity;
  hourCycle: HourCycle;
  locale: string;
};
type Shape = Omit<Format, 'locale'>;

/**
 * One segment, in the order the layout shows them.
 * @stable
 */
export type DateInputSegmentData = {
  type: DateInputSegmentType;
  /** What it shows: the padded number, what's being typed, AM or PM, or its placeholder. */
  text: string;
  /** Whether it shows its placeholder (an empty editable segment). */
  placeholder: boolean;
  /** The number it holds, or `null` while empty. AM is 0 and PM is 1. */
  value: number | null;
  min: number;
  max: number;
  /** Whether it's a segment you type in, rather than the text between segments. */
  editable: boolean;
};

export const emptyFields = (): Fields => ({
  year: null,
  month: null,
  day: null,
  hour: null,
  minute: null,
  second: null,
  dayPeriod: null,
});

const pad = (value: number, length: number) => String(value).padStart(length, '0');
const bidiMarks = /[‎‏؜]/g;
const digitsOf = (type: EditableType) => (type === 'year' ? 4 : 2);

/** The segments a format shows. A time input always shows minutes. */
export function typesOf({ kind, granularity, hourCycle }: Shape): EditableType[] {
  const unit = kind === 'time' && granularity === 'day' ? 'minute' : granularity;
  const types: EditableType[] = kind === 'date' ? ['year', 'month', 'day'] : [];
  if (unit === 'day') return types;
  types.push('hour');
  if (unit !== 'hour') types.push('minute');
  if (unit === 'second') types.push('second');
  if (hourCycle === 12) types.push('dayPeriod');
  return types;
}

const layouts = new Map<string, LayoutItem[]>();

/**
 * The locale's order and literals for a format, from `Intl` (the default layout).
 * @stable
 */
export function layoutOf(format: Format): LayoutItem[] {
  const key = JSON.stringify(format);
  let layout = layouts.get(key);
  if (layout) return layout;
  const types = typesOf(format);
  const has = (type: string): type is EditableType => types.some(editable => editable === type);
  const formatter = new Intl.DateTimeFormat(format.locale, {
    timeZone: 'UTC',
    calendar: 'gregory',
    numberingSystem: 'latn',
    ...(has('year') && { year: 'numeric', month: '2-digit', day: '2-digit' }),
    ...(has('hour') && { hour: '2-digit', hourCycle: format.hourCycle === 12 ? 'h12' : 'h23' }),
    ...(has('minute') && { minute: '2-digit' }),
    ...(has('second') && { second: '2-digit' }),
  });
  layout = [];
  for (const part of formatter.formatToParts(Date.UTC(2001, 1, 3, 16, 5, 6))) {
    if (part.type === 'literal') {
      // Engines differ on the space before AM or PM, so the server's matches the browser's.
      const text = part.value.replace(bidiMarks, '').replace(/\s/g, ' ');
      const last = layout[layout.length - 1];
      if (last?.type === 'literal') last.text += text;
      else if (text) layout.push({ type: 'literal', text });
    } else if (has(part.type)) {
      layout.push({ type: part.type, text: '' });
    }
  }
  while (layout[0]?.type === 'literal') layout.shift();
  while (layout[layout.length - 1]?.type === 'literal') layout.pop();
  layouts.set(key, layout);
  return layout;
}

const periodNames = new Map<string, [am: string, pm: string]>();

/** The locale's names for AM and PM. */
export function dayPeriodsOf(locale: string): [am: string, pm: string] {
  let names = periodNames.get(locale);
  if (!names) {
    const formatter = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      hourCycle: 'h12',
      timeZone: 'UTC',
    });
    const name = (hour: number) =>
      formatter.formatToParts(Date.UTC(2001, 0, 1, hour)).find(part => part.type === 'dayPeriod')
        ?.value;
    names = [name(0) ?? 'AM', name(12) ?? 'PM'];
    periodNames.set(locale, names);
  }
  return names;
}

const fieldNames = new Map<string, string>();
const englishNames: Record<EditableType, string> = {
  year: 'year',
  month: 'month',
  day: 'day',
  hour: 'hour',
  minute: 'minute',
  second: 'second',
  dayPeriod: 'AM/PM',
};

/**
 * A segment's name in the locale, like "month", which names it to assistive technology.
 * @experimental
 */
export function labelOf(type: EditableType, locale: string): string {
  const key = `${locale}|${type}`;
  let name = fieldNames.get(key);
  if (name === undefined) {
    try {
      name =
        new Intl.DisplayNames(locale, { type: 'dateTimeField' }).of(type) ?? englishNames[type];
    } catch {
      name = englishNames[type];
    }
    fieldNames.set(key, name);
  }
  return name;
}

/** The numbers a segment takes. A day takes 1–31 whatever the month; blur fits it (`constrainFields`). */
export function boundsOf(
  type: EditableType,
  _fields: Fields,
  format: Shape,
): { min: number; max: number } {
  // Behavior: react-stately IncompleteDate.getSegmentLimits (recon date-input.md §2.1): the day's
  // max is the calendar's 31, not the month's.
  switch (type) {
    case 'year':
      return { min: 1, max: 9999 };
    case 'month':
      return { min: 1, max: 12 };
    case 'day':
      return { min: 1, max: 31 };
    case 'hour':
      return format.hourCycle === 12 ? { min: 1, max: 12 } : { min: 0, max: 23 };
    case 'dayPeriod':
      return { min: 0, max: 1 };
    default:
      return { min: 0, max: 59 };
  }
}

/** Fits a day past its month's end to the month's last day (February 29 while the year is unknown). */
export function constrainFields(fields: Fields): Fields {
  if (fields.day === null || fields.month === null) return fields;
  const last = daysInMonth(fields.year ?? 2000, fields.month);
  return fields.day > last ? { ...fields, day: last } : fields;
}

const placeholderOf = (type: EditableType, locale: string) => {
  if (type === 'dayPeriod') return dayPeriodsOf(locale)[0];
  if (type === 'year' || type === 'month' || type === 'day') {
    return fieldPlaceholder(type, locale).toLocaleLowerCase(locale);
  }
  return '––';
};

/**
 * The segments an input shows for its fields, in the layout's order (the locale's by default).
 * What's being typed shows as typed, unpadded, until the segment is done; an empty segment shows
 * its placeholder (`yyyy` / `mm` / `dd` in the locale's letters, `––` for a time, AM for AM/PM).
 */
export function segmentsOf(
  format: Format,
  fields: Fields,
  buffer: Buffer,
  layout: LayoutItem[] = layoutOf(format),
): DateInputSegmentData[] {
  return layout.map(({ type, text }) => {
    if (type === 'literal' || type === 'era') {
      return { type, text, placeholder: false, value: null, min: 0, max: 0, editable: false };
    }
    const value = fields[type];
    const typing = buffer?.type === type ? buffer.text : null;
    const empty = value === null && !typing;
    return {
      type,
      text:
        typing ?? (empty ? placeholderOf(type, format.locale) : textOf(type, value, format.locale)),
      placeholder: empty,
      value,
      ...boundsOf(type, fields, format),
      editable: true,
    };
  });
}

function textOf(type: EditableType, value: number | null, locale: string) {
  if (value === null) return '';
  if (type === 'dayPeriod') return dayPeriodsOf(locale)[value] ?? '';
  return pad(value, digitsOf(type));
}

// Setting an hour on a 12 hour clock fills an empty AM/PM with AM, the period of the 00:00
// placeholder.
function withHour(fields: Fields, format: Shape): Fields {
  // Behavior: react-stately IncompleteDate.set (recon date-input.md §2.2).
  return format.hourCycle === 12 && fields.hour !== null && fields.dayPeriod === null
    ? { ...fields, dayPeriod: 0 }
    : fields;
}

/**
 * A digit typed into a segment. It adds to what's being typed; a number past the segment's max
 * starts over from the digit. The segment is done (focus moves on) once no other digit could
 * follow, like "4" for a month or "12" for an hour. Anything but a digit is ignored.
 */
export function typeDigit(
  fields: Fields,
  buffer: Buffer,
  type: EditableType,
  digit: string,
  format: Shape,
): { fields: Fields; buffer: Buffer; done: boolean } {
  // Behavior: react-aria useDateSegment onInput (recon date-input.md §2.3): separators and letters
  // are ignored; done when `Number(typed + '0') > max` or the typed length reaches max's digits.
  if (type === 'dayPeriod' || !/^\d$/.test(digit)) return { fields, buffer, done: false };
  const { min, max } = boundsOf(type, fields, format);
  const text = (buffer?.type === type ? buffer.text : '') + digit;
  const typed = Number(text);
  const number = typed > max ? Number(digit) : typed;
  const done = Number(`${typed}0`) > max || text.length >= String(max).length;
  const next = withHour(
    { ...fields, [type]: number >= min && number <= max ? number : null },
    format,
  );
  return { fields: next, buffer: done ? null : { type, text }, done };
}

/** A letter typed into AM/PM: the period whose locale name starts with it, ignoring case and accents. */
export function typePeriod(fields: Fields, letter: string, locale: string): Fields | undefined {
  // Behavior: react-aria useDateSegment `startsWith` through useFilter({ sensitivity: 'base' }).
  const collator = new Intl.Collator(locale, { usage: 'search', sensitivity: 'base' });
  const key = letter.normalize('NFC');
  const index = dayPeriodsOf(locale).findIndex(
    name => collator.compare(name.normalize('NFC').slice(0, key.length), key) === 0,
  );
  return index === -1 ? undefined : { ...fields, dayPeriod: index };
}

/**
 * Steps a segment by `delta`, wrapping at its ends without touching the others: a minute past 59 is
 * 0 and the hour stays, a day wraps at 31 and is held until blur. An empty segment starts at
 * `start` (`startFields`, today at 00:00) in either direction; an empty AM/PM steps from AM. With
 * `round` (the default), the year, minute and second land on a multiple of the step, so Page Up
 * takes a minute of 07 to 15 and Page Down to 00.
 */
export function stepField(
  fields: Fields,
  type: EditableType,
  delta: number,
  format: Shape,
  start: Fields,
  round = true,
): Fields {
  // Behavior: react-stately IncompleteDate.cycle and cycleValue (recon date-input.md §2.2–§2.3).
  const current = fields[type];
  if (current === null && type !== 'dayPeriod') {
    const next = { ...fields, [type]: start[type] };
    // The placeholder's hour sets AM/PM too, even over a chosen period (react-stately).
    return type === 'hour' && format.hourCycle === 12 ? { ...next, dayPeriod: 0 } : next;
  }
  const { min, max } = boundsOf(type, fields, format);
  const from = current ?? 0;
  let value: number;
  if (round && (type === 'year' || type === 'minute' || type === 'second')) {
    value = from + Math.sign(delta);
    if (value < min) value = max;
    const step = Math.abs(delta);
    value = (delta > 0 ? Math.ceil(value / step) : Math.floor(value / step)) * step;
    if (value > max) value = min;
  } else {
    const span = max - min + 1;
    value = min + ((((from - min + delta) % span) + span) % span);
  }
  return withHour({ ...fields, [type]: value }, format);
}

/** Sets a segment to its smallest or largest number; on a 12 hour clock Home is 12 and End is 11. */
export function stepToEnd(
  fields: Fields,
  type: EditableType,
  end: 'min' | 'max',
  format: Shape,
): Fields {
  // Behavior: react-stately useDateFieldState incrementToMax / decrementToMin.
  const { min, max } = boundsOf(type, fields, format);
  const h12 = type === 'hour' && format.hourCycle === 12;
  const value = end === 'min' ? (h12 ? 12 : min) : h12 ? 11 : max;
  return withHour({ ...fields, [type]: value }, format);
}

const pageSteps: Record<EditableType, number> = {
  year: 5,
  month: 2,
  day: 7,
  hour: 2,
  minute: 15,
  second: 15,
  dayPeriod: 1,
};

/** The step Page Up and Page Down take in a segment. */
export const pageStepOf = (type: EditableType): number => pageSteps[type];

/**
 * Backspace and Delete alike: drop the last character the segment shows (its padded text, or
 * what's being typed). A remainder that is empty or zero clears the segment in that press;
 * otherwise the segment takes the remainder and typing continues from it. AM/PM clears. `empty` is
 * true when the segment was already empty, so focus goes to the previous one.
 */
export function removeDigit(
  fields: Fields,
  buffer: Buffer,
  type: EditableType,
  format: Shape,
): { fields: Fields; buffer: Buffer; empty: boolean } {
  // Behavior: react-aria useDateSegment backspace (recon date-input.md §2.3), on the shown text.
  const typing = buffer?.type === type ? buffer.text : null;
  const value = fields[type];
  if (value === null && !typing) return { fields, buffer: null, empty: true };
  const cleared = { fields: { ...fields, [type]: null }, buffer: null, empty: false };
  if (type === 'dayPeriod') return cleared;
  const text = (typing ?? pad(value ?? 0, digitsOf(type))).slice(0, -1);
  const number = Number(text);
  if (!text || number === 0) return cleared;
  return {
    fields: withHour({ ...fields, [type]: number }, format),
    buffer: { type, text },
    empty: false,
  };
}

/** Where an empty segment starts on an arrow key: today's date at 00:00 (12 AM on a 12 hour clock). */
export function startFields(today: ISODate, format: Shape): Fields {
  return fieldsOf(withTime(today, '00:00:00'), {
    kind: 'date',
    granularity: 'second',
    hourCycle: format.hourCycle,
  });
}

/** The value the fields make, or `null` while any segment shown is empty or the date isn't real. */
// biome-ignore lint/suspicious/noShadowRestrictedNames: the UI SDK name, kept per R180; a module export, never a member
export function valueOf(fields: Fields, format: Shape): string | null {
  const types = typesOf(format);
  if (types.some(type => fields[type] === null)) return null;
  let date = '';
  if (format.kind === 'date') {
    date = isoDate(fields.year ?? 0, fields.month ?? 0, fields.day ?? 0) ?? '';
    if (!date) return null;
    if (!types.includes('hour')) return date;
  }
  const hour = fields.hour ?? 0;
  const hour24 = format.hourCycle === 12 ? (hour % 12) + (fields.dayPeriod === 1 ? 12 : 0) : hour;
  const minute = types.includes('minute') ? (fields.minute ?? 0) : 0; // hour granularity → HH:00
  let time = `${pad(hour24, 2)}:${pad(minute, 2)}`;
  if (types.includes('second')) time += `:${pad(fields.second ?? 0, 2)}`;
  return format.kind === 'date' ? `${date}T${time}` : time;
}

/** The fields an ISO value fills, for the segments an input shows; nothing for anything else. */
export function fieldsOf(value: string | null, format: Shape): Fields {
  const fields = emptyFields();
  const parts = partsOf(value);
  if (!parts) return fields;
  const types = typesOf(format);
  if (format.kind === 'date') {
    if (!parts.date) return fields;
    const [year, month, day] = parts.date.split('-').map(Number);
    Object.assign(fields, { year, month, day });
  }
  if (types.includes('hour')) {
    if (!parts.time && format.kind === 'time') return fields;
    const { hour, minute, second = 0 } = parts.time ?? { hour: 0, minute: 0 };
    fields.hour = format.hourCycle === 12 ? hour % 12 || 12 : hour;
    if (format.hourCycle === 12) fields.dayPeriod = hour >= 12 ? 1 : 0;
    if (types.includes('minute')) fields.minute = minute;
    if (types.includes('second')) fields.second = second;
  }
  return fields;
}

/** A value in the input's own shape (a date and a time cut to its smallest unit), or `null`. */
export function normalizeValue(value: unknown, format: Shape): string | null {
  return valueOf(fieldsOf(typeof value === 'string' ? value : null, format), format);
}

/** Whether a value falls before `min` or after `max`; a date-only bound takes the whole day. */
export function isOutOfRange(value: string, min?: string, max?: string): boolean {
  return (
    (min !== undefined && compareTemporal(value, min) < 0) ||
    (max !== undefined && compareTemporal(value, max) > 0)
  );
}
