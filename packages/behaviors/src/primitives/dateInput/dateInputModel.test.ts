// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The "segments" cases are ported from UI SDK `test/date-input.test.ts`; the parity tables pin the
// DS oracle rows of recon date-input.md §2.1–§2.3 (written fresh, behavior sources cited).
import { describe, expect, it } from '@rstest/core';
import {
  boundsOf,
  constrainFields,
  dayPeriodsOf,
  type EditableType,
  emptyFields,
  type Fields,
  type Format,
  fieldsOf,
  isOutOfRange,
  labelOf,
  layoutOf,
  normalizeValue,
  pageStepOf,
  removeDigit,
  segmentsOf,
  startFields,
  stepField,
  stepToEnd,
  typeDigit,
  typePeriod,
  typesOf,
  // biome-ignore lint/suspicious/noShadowRestrictedNames: the UI SDK name (see dateInputModel.ts)
  valueOf,
} from './dateInputModel';

type Shape = Omit<Format, 'locale'>;
const DATE: Shape = { kind: 'date', granularity: 'day', hourCycle: 24 };
const DATE_MINUTE: Shape = { kind: 'date', granularity: 'minute', hourCycle: 24 };
const DATE_MINUTE_12: Shape = { kind: 'date', granularity: 'minute', hourCycle: 12 };
const TIME_24: Shape = { kind: 'time', granularity: 'minute', hourCycle: 24 };
const TIME_12: Shape = { kind: 'time', granularity: 'minute', hourCycle: 12 };
const TIME_SECOND: Shape = { kind: 'time', granularity: 'second', hourCycle: 24 };

const order = (
  locale: string,
  kind: Format['kind'],
  granularity: Format['granularity'],
  hourCycle: 12 | 24,
) =>
  layoutOf({ kind, granularity, hourCycle, locale })
    .map(item => (item.type === 'literal' ? item.text : item.type))
    .join(' ')
    .replace(/\s/g, ' ');

const fields = (values: Partial<Fields>): Fields => ({ ...emptyFields(), ...values });

/** Types `digits` into `type` from `start`, like a run of key presses. */
function typeAll(start: Fields, type: EditableType, digits: string, shape: Shape = DATE) {
  let state = {
    fields: start,
    buffer: null as ReturnType<typeof typeDigit>['buffer'],
    done: false,
  };
  for (const digit of digits) state = typeDigit(state.fields, state.buffer, type, digit, shape);
  return state;
}

describe('segments (UI SDK)', () => {
  it("follow the locale's order, separators and clock", () => {
    expect(order('en-US', 'date', 'day', 12)).toBe('month / day / year');
    expect(order('de-DE', 'date', 'day', 24)).toBe('day . month . year');
    expect(order('ja-JP', 'date', 'day', 24)).toBe('year / month / day');
    expect(order('en-US', 'date', 'minute', 12)).toBe(
      'month / day / year ,  hour : minute   dayPeriod',
    );
    expect(order('ko-KR', 'time', 'minute', 12)).toBe('dayPeriod   hour : minute');
    expect(order('en-GB', 'time', 'second', 24)).toBe('hour : minute : second');
  });

  it('a digit that leaves no room for another finishes its segment', () => {
    const one = typeDigit(emptyFields(), null, 'month', '1', DATE);
    expect(one).toMatchObject({ done: false, buffer: { type: 'month', text: '1' } });
    expect(one.fields.month).toBe(1);
    const twelve = typeDigit(one.fields, one.buffer, 'month', '2', DATE);
    expect(twelve).toMatchObject({ done: true, buffer: null });
    expect(twelve.fields.month).toBe(12);
    expect(typeDigit(emptyFields(), null, 'month', '4', DATE)).toMatchObject({ done: true });
    expect(typeDigit(emptyFields(), null, 'hour', '3', TIME_24)).toMatchObject({ done: true });
    expect(typeDigit(emptyFields(), null, 'hour', '2', TIME_24)).toMatchObject({ done: false });
    expect(typeDigit(emptyFields(), null, 'hour', '2', TIME_12)).toMatchObject({ done: true });
  });

  it("a digit that doesn't fit starts the segment over", () => {
    const one = typeDigit(emptyFields(), null, 'month', '1', DATE);
    const next = typeDigit(one.fields, one.buffer, 'month', '5', DATE);
    expect(next.fields.month).toBe(5);
    expect(next.done).toBe(true);
  });

  it('a zero waits for the digit after it', () => {
    const zero = typeDigit(emptyFields(), null, 'day', '0', DATE);
    expect(zero.fields.day).toBeNull();
    expect(zero.done).toBe(false);
    expect(typeDigit(zero.fields, zero.buffer, 'day', '7', DATE).fields.day).toBe(7);
  });

  it('arrow keys wrap within a segment and leave the others alone', () => {
    const value = fieldsOf('2026-12-31T23:59', DATE_MINUTE);
    expect(stepField(value, 'minute', 1, DATE_MINUTE, emptyFields())).toMatchObject({
      minute: 0,
      hour: 23,
      day: 31,
    });
    expect(stepField(value, 'month', 1, DATE_MINUTE, emptyFields())).toMatchObject({
      month: 1,
      year: 2026,
    });
  });

  // Replaces UI SDK "a day past its month's end becomes the month's last day": the oracle holds the
  // day while stepping (react-stately IncompleteDate.cycle) and constrains it on blur.
  it("stepping the month holds a day past the month's end until constrainFields", () => {
    const stepped = stepField(fieldsOf('2026-01-31', DATE), 'month', 1, DATE, emptyFields());
    expect(stepped).toMatchObject({ month: 2, day: 31 });
    expect(valueOf(stepped, DATE)).toBeNull();
    expect(constrainFields(stepped)).toMatchObject({ month: 2, day: 28 });
    const leap = stepField(fieldsOf('2028-01-31', DATE), 'month', 1, DATE, emptyFields());
    expect(constrainFields(leap)).toMatchObject({ month: 2, day: 29 });
  });

  it('a 12 hour clock keeps AM and PM apart from the hour', () => {
    expect(fieldsOf('00:30', TIME_12)).toMatchObject({ hour: 12, dayPeriod: 0 });
    expect(fieldsOf('12:30', TIME_12)).toMatchObject({ hour: 12, dayPeriod: 1 });
    expect(valueOf({ ...fieldsOf('13:05', TIME_12) }, TIME_12)).toBe('13:05');
    expect(valueOf(fields({ hour: 12, minute: 0, dayPeriod: 0 }), TIME_12)).toBe('00:00');
    expect(valueOf(fields({ hour: 7, minute: 0, dayPeriod: null }), TIME_12)).toBeNull();
  });

  it("values take the input's shape", () => {
    expect(normalizeValue('2026-11-02', DATE)).toBe('2026-11-02');
    expect(normalizeValue('2026-11-02T14:30:15', DATE)).toBe('2026-11-02');
    expect(normalizeValue('2026-11-02', DATE_MINUTE)).toBe('2026-11-02T00:00');
    expect(normalizeValue('2026-02-30', DATE)).toBeNull();
    expect(normalizeValue('14:30:15', TIME_SECOND)).toBe('14:30:15');
    expect(normalizeValue('25:00', TIME_24)).toBeNull();
  });

  // UI SDK "a bound with a date alone takes the whole day" (compareTo), through isOutOfRange.
  it('a bound with a date alone takes the whole day', () => {
    expect(isOutOfRange('2026-12-31T23:59', undefined, '2026-12-31')).toBe(false);
    expect(isOutOfRange('2027-01-01T00:00', undefined, '2026-12-31')).toBe(true);
    expect(isOutOfRange('09:00', '09:30:00')).toBe(true);
  });
});

describe('typesOf', () => {
  const rows: [Shape, EditableType[]][] = [
    [{ kind: 'date', granularity: 'day', hourCycle: 24 }, ['year', 'month', 'day']],
    [{ kind: 'date', granularity: 'day', hourCycle: 12 }, ['year', 'month', 'day']],
    [{ kind: 'date', granularity: 'hour', hourCycle: 24 }, ['year', 'month', 'day', 'hour']],
    [
      { kind: 'date', granularity: 'hour', hourCycle: 12 },
      ['year', 'month', 'day', 'hour', 'dayPeriod'],
    ],
    [
      { kind: 'date', granularity: 'minute', hourCycle: 24 },
      ['year', 'month', 'day', 'hour', 'minute'],
    ],
    [
      { kind: 'date', granularity: 'minute', hourCycle: 12 },
      ['year', 'month', 'day', 'hour', 'minute', 'dayPeriod'],
    ],
    [
      { kind: 'date', granularity: 'second', hourCycle: 24 },
      ['year', 'month', 'day', 'hour', 'minute', 'second'],
    ],
    [
      { kind: 'date', granularity: 'second', hourCycle: 12 },
      ['year', 'month', 'day', 'hour', 'minute', 'second', 'dayPeriod'],
    ],
    [{ kind: 'time', granularity: 'day', hourCycle: 24 }, ['hour', 'minute']],
    [{ kind: 'time', granularity: 'day', hourCycle: 12 }, ['hour', 'minute', 'dayPeriod']],
    [{ kind: 'time', granularity: 'hour', hourCycle: 24 }, ['hour']],
    [{ kind: 'time', granularity: 'hour', hourCycle: 12 }, ['hour', 'dayPeriod']],
    [{ kind: 'time', granularity: 'minute', hourCycle: 24 }, ['hour', 'minute']],
    [{ kind: 'time', granularity: 'minute', hourCycle: 12 }, ['hour', 'minute', 'dayPeriod']],
    [{ kind: 'time', granularity: 'second', hourCycle: 24 }, ['hour', 'minute', 'second']],
    [
      { kind: 'time', granularity: 'second', hourCycle: 12 },
      ['hour', 'minute', 'second', 'dayPeriod'],
    ],
  ];
  it.each(rows)('%o → %o', (shape, types) => {
    expect(typesOf(shape)).toEqual(types);
  });
});

describe('layout, labels and periods', () => {
  it('lays an en-US date out month/day/year and a ru-RU one day.month.year', () => {
    expect(layoutOf({ ...DATE, locale: 'en-US' })).toEqual([
      { type: 'month', text: '' },
      { type: 'literal', text: '/' },
      { type: 'day', text: '' },
      { type: 'literal', text: '/' },
      { type: 'year', text: '' },
    ]);
    expect(order('ru-RU', 'date', 'day', 24)).toBe('day . month . year');
  });

  it('names segments through Intl', () => {
    expect(labelOf('day', 'en-US')).toBe('day');
    expect(labelOf('dayPeriod', 'en-US')).toBe('AM/PM');
    expect(dayPeriodsOf('en-US')).toEqual(['AM', 'PM']);
  });

  it('bounds a day by 31 whatever the month, and the hour by the clock', () => {
    expect(boundsOf('day', fields({ year: 2026, month: 2 }), DATE)).toEqual({ min: 1, max: 31 });
    expect(boundsOf('month', emptyFields(), DATE)).toEqual({ min: 1, max: 12 });
    expect(boundsOf('year', emptyFields(), DATE)).toEqual({ min: 1, max: 9999 });
    expect(boundsOf('hour', emptyFields(), TIME_12)).toEqual({ min: 1, max: 12 });
    expect(boundsOf('hour', emptyFields(), TIME_24)).toEqual({ min: 0, max: 23 });
    expect(boundsOf('minute', emptyFields(), TIME_24)).toEqual({ min: 0, max: 59 });
    expect(boundsOf('dayPeriod', emptyFields(), TIME_12)).toEqual({ min: 0, max: 1 });
  });

  it('shows placeholders for empty segments', () => {
    const en = segmentsOf({ ...DATE_MINUTE_12, locale: 'en-US' }, emptyFields(), null);
    const text = Object.fromEntries(en.filter(s => s.editable).map(s => [s.type, s.text]));
    expect(text).toEqual({
      month: 'mm',
      day: 'dd',
      year: 'yyyy',
      hour: '––',
      minute: '––',
      dayPeriod: 'AM',
    });
    expect(en.filter(s => s.editable).every(s => s.placeholder && s.value === null)).toBe(true);
    const literal = en.find(s => s.type === 'literal');
    expect(literal).toMatchObject({ text: '/', placeholder: false, editable: false, value: null });
    const ru = segmentsOf({ ...DATE, locale: 'ru-RU' }, emptyFields(), null);
    expect(ru.filter(s => s.editable).map(s => s.text)).toEqual(['дд', 'мм', 'гггг']);
  });

  it('shows values padded, a buffer as typed, and takes a layout override', () => {
    const format: Format = { ...DATE, locale: 'en-US' };
    const shown = segmentsOf(format, fields({ year: 2026, month: 3, day: 5 }), {
      type: 'day',
      text: '0',
    });
    expect(shown.map(s => s.text)).toEqual(['03', '/', '0', '/', '2026']);
    expect(shown[0]).toMatchObject({
      value: 3,
      min: 1,
      max: 12,
      placeholder: false,
      editable: true,
    });
    const custom = segmentsOf(format, fields({ year: 2026, month: 3, day: 5 }), null, [
      { type: 'day', text: '' },
      { type: 'literal', text: ' ' },
      { type: 'month', text: '' },
    ]);
    expect(custom.map(s => s.text)).toEqual(['05', ' ', '03']);
  });
});

describe('typing (parity: react-aria useDateSegment onInput, recon date-input.md §2.3)', () => {
  // [type, shape, digits, expected value, expected buffer text, done]
  const rows: [EditableType, Shape, string, number | null, string | null, boolean][] = [
    ['month', DATE, '1', 1, '1', false],
    ['month', DATE, '13', 3, null, true],
    ['month', DATE, '3', 3, null, true],
    ['day', DATE, '3', 3, '3', false],
    ['day', DATE, '35', 5, null, true],
    ['day', DATE, '32', 2, null, true],
    ['day', DATE, '31', 31, null, true],
    ['day', DATE, '0', null, '0', false],
    ['day', DATE, '4', 4, null, true],
    ['year', DATE, '2', 2, '2', false],
    ['year', DATE, '202', 202, '202', false],
    ['year', DATE, '2026', 2026, null, true],
    ['hour', TIME_12, '1', 1, '1', false],
    ['hour', TIME_12, '2', 2, null, true],
    ['hour', TIME_12, '0', null, '0', false],
    ['hour', TIME_24, '2', 2, '2', false],
    ['hour', TIME_24, '3', 3, null, true],
    ['hour', TIME_24, '25', 5, null, true],
    ['minute', TIME_24, '5', 5, '5', false],
    ['minute', TIME_24, '6', 6, null, true],
    ['minute', TIME_24, '07', 7, null, true],
  ];
  it.each(rows)('%s %#: %s typed', (type, shape, digits, value, buffer, done) => {
    const state = typeAll(emptyFields(), type, digits, shape);
    expect(state.fields[type]).toBe(value);
    expect(state.buffer?.text ?? null).toBe(buffer);
    expect(state.done).toBe(done);
  });

  it('bounds the day by 31 while typing, even in February', () => {
    const feb = fields({ year: 2026, month: 2 });
    const state = typeAll(feb, 'day', '30');
    expect(state).toMatchObject({ done: true, buffer: null });
    expect(state.fields.day).toBe(30);
    expect(valueOf(state.fields, DATE)).toBeNull();
    expect(constrainFields(state.fields).day).toBe(28);
  });

  it('keeps February 29 while a year is typed, and does not constrain on typing', () => {
    const state = typeAll(fields({ month: 2, day: 29 }), 'year', '2027');
    expect(state.fields.day).toBe(29);
  });

  it('ignores separators and letters in numeric segments', () => {
    for (const key of ['/', '.', '-', ' ', 'a']) {
      const one = typeDigit(emptyFields(), { type: 'day', text: '1' }, 'day', key, DATE);
      expect(one).toEqual({
        fields: emptyFields(),
        buffer: { type: 'day', text: '1' },
        done: false,
      });
    }
  });

  it('fills an empty AM/PM with AM when an hour is set on a 12 hour clock', () => {
    expect(typeAll(emptyFields(), 'hour', '5', TIME_12).fields.dayPeriod).toBe(0);
    const pm = fields({ dayPeriod: 1 });
    expect(typeAll(pm, 'hour', '5', TIME_12).fields.dayPeriod).toBe(1);
    expect(typeAll(emptyFields(), 'hour', '5', TIME_24).fields.dayPeriod).toBeNull();
  });

  it('types AM/PM by the first letter of the locale name, base sensitivity', () => {
    expect(typePeriod(emptyFields(), 'p', 'en-US')?.dayPeriod).toBe(1);
    expect(typePeriod(emptyFields(), 'A', 'en-US')?.dayPeriod).toBe(0);
    expect(typePeriod(emptyFields(), 'x', 'en-US')).toBeUndefined();
    expect(typePeriod(emptyFields(), '1', 'en-US')).toBeUndefined();
  });

  it('where both local names start with P, p picks AM and a picks nothing, as react-aria does', () => {
    // react-aria useDateSegment: `startsWith(am, key)` first, then pm (probed on DS TimeInput).
    for (const locale of ['ms-MY', 'lt-LT', 'lv-LV']) {
      expect(typePeriod(fields({ dayPeriod: 1 }), 'p', locale)?.dayPeriod).toBe(0);
      expect(typePeriod(fields({ dayPeriod: 1 }), 'a', locale)).toBeUndefined();
    }
  });

  // UI SDK e028570f, not ported (R288): DS TimeInput keeps react-aria's rule above.
  it.skip('P chooses PM and A chooses AM where both local names start with P', () => {
    for (const locale of ['ms-MY', 'lt-LT', 'lv-LV']) {
      expect(typePeriod(fields({ dayPeriod: 0 }), 'p', locale)?.dayPeriod).toBe(1);
      expect(typePeriod(fields({ dayPeriod: 1 }), 'a', locale)?.dayPeriod).toBe(0);
    }
  });
});

describe('arrows, pages, Home and End (parity: react-stately IncompleteDate.cycle)', () => {
  const today = startFields('2026-07-08', DATE_MINUTE_12);

  it('starts an empty segment from today at 00:00, in both directions', () => {
    expect(today).toMatchObject({
      year: 2026,
      month: 7,
      day: 8,
      hour: 12,
      dayPeriod: 0,
      minute: 0,
      second: 0,
    });
    expect(startFields('2026-07-08', DATE_MINUTE)).toMatchObject({ hour: 0, dayPeriod: null });
    for (const delta of [1, -1, 2, -15]) {
      for (const type of ['year', 'month', 'day', 'minute'] as const) {
        expect(stepField(emptyFields(), type, delta, DATE_MINUTE_12, today)[type]).toBe(
          today[type],
        );
      }
      expect(stepField(emptyFields(), 'hour', delta, DATE_MINUTE_12, today)).toMatchObject({
        hour: 12,
        dayPeriod: 0,
      });
    }
  });

  it('steps an empty AM/PM from AM: either arrow gives PM', () => {
    expect(stepField(emptyFields(), 'dayPeriod', 1, TIME_12, today).dayPeriod).toBe(1);
    expect(stepField(emptyFields(), 'dayPeriod', -1, TIME_12, today).dayPeriod).toBe(1);
    expect(stepField(fields({ dayPeriod: 1 }), 'dayPeriod', 1, TIME_12, today).dayPeriod).toBe(0);
  });

  it('wraps a day at 31 whatever the month', () => {
    const feb = fields({ year: 2026, month: 2, day: 28 });
    expect(stepField(feb, 'day', 1, DATE, today).day).toBe(29);
    expect(stepField(fields({ day: 31 }), 'day', 1, DATE, today).day).toBe(1);
    expect(stepField(fields({ day: 1 }), 'day', -1, DATE, today).day).toBe(31);
  });

  it('wraps an hour on its clock without flipping AM/PM', () => {
    expect(stepField(fields({ hour: 12, dayPeriod: 0 }), 'hour', 1, TIME_12, today)).toMatchObject({
      hour: 1,
      dayPeriod: 0,
    });
    expect(stepField(fields({ hour: 11, dayPeriod: 0 }), 'hour', 1, TIME_12, today).hour).toBe(12);
    expect(stepField(fields({ hour: 0 }), 'hour', -1, TIME_24, today).hour).toBe(23);
  });

  it('pages year 5, month 2, day 7, hour 2, minute 15, second 15', () => {
    expect(
      (['year', 'month', 'day', 'hour', 'minute', 'second', 'dayPeriod'] as const).map(pageStepOf),
    ).toEqual([5, 2, 7, 2, 15, 15, 1]);
  });

  // [type, from, delta, expected]
  const pages: [EditableType, number, number, number][] = [
    ['minute', 7, 15, 15],
    ['minute', 7, -15, 0],
    ['minute', 0, 15, 15],
    ['minute', 0, -15, 45],
    ['minute', 50, 15, 0],
    ['second', 7, 15, 15],
    ['second', 7, -15, 0],
    ['year', 2026, 5, 2030],
    ['year', 2026, -5, 2025],
    ['month', 12, 2, 2],
    ['month', 1, -2, 11],
    ['day', 30, 7, 6],
    ['hour', 23, 2, 1],
  ];
  it.each(pages)(
    'pages %s %i by %i to %i (minute, second and year round to the step)',
    (type, from, delta, to) => {
      const shape = type === 'hour' || type === 'minute' || type === 'second' ? TIME_SECOND : DATE;
      expect(stepField(fields({ [type]: from }), type, delta, shape, today)[type]).toBe(to);
    },
  );

  it('steps plainly when rounding is turned off', () => {
    expect(stepField(fields({ minute: 7 }), 'minute', 15, TIME_24, today, false).minute).toBe(22);
  });

  it('goes Home to 12 and End to 11 on a 12 hour clock', () => {
    expect(stepToEnd(emptyFields(), 'hour', 'min', TIME_12)).toMatchObject({
      hour: 12,
      dayPeriod: 0,
    });
    expect(stepToEnd(fields({ dayPeriod: 1 }), 'hour', 'max', TIME_12)).toMatchObject({
      hour: 11,
      dayPeriod: 1,
    });
    expect(stepToEnd(emptyFields(), 'hour', 'min', TIME_24).hour).toBe(0);
    expect(stepToEnd(emptyFields(), 'hour', 'max', TIME_24).hour).toBe(23);
  });

  it('ends a day at 31 even in February; the display holds it until blur', () => {
    const feb = stepToEnd(fields({ year: 2026, month: 2 }), 'day', 'max', DATE);
    expect(feb.day).toBe(31);
    expect(constrainFields(feb).day).toBe(28);
    expect(stepToEnd(emptyFields(), 'month', 'min', DATE).month).toBe(1);
    expect(stepToEnd(emptyFields(), 'year', 'max', DATE).year).toBe(9999);
  });
});

describe('Backspace and Delete (parity: react-aria useDateSegment backspace)', () => {
  // [type, shape, start value, buffer text or null, expected value, expected buffer text]
  const rows: [EditableType, Shape, number, string | null, number | null, string | null][] = [
    ['day', DATE, 5, null, null, null],
    ['day', DATE, 15, null, 1, '1'],
    ['day', DATE, 1, null, null, null],
    ['month', DATE, 1, null, null, null],
    ['month', DATE, 12, null, 1, '1'],
    ['hour', TIME_24, 1, null, null, null],
    ['minute', TIME_24, 5, null, null, null],
    ['minute', TIME_24, 45, null, 4, '4'],
    ['year', DATE, 2026, null, 202, '202'],
    ['year', DATE, 202, '202', 20, '20'],
    ['day', DATE, 3, '3', null, null],
  ];
  it.each(rows)(
    '%s %#: drops the last shown character',
    (type, shape, from, typed, value, buffer) => {
      const result = removeDigit(
        fields({ [type]: from }),
        typed === null ? null : { type, text: typed },
        type,
        shape,
      );
      expect(result.fields[type]).toBe(value);
      expect(result.buffer?.text ?? null).toBe(buffer);
      expect(result.empty).toBe(false);
    },
  );

  it('runs 15 → 1 → empty and continues typing from the remainder', () => {
    const first = removeDigit(fields({ day: 15 }), null, 'day', DATE);
    const typed = typeDigit(first.fields, first.buffer, 'day', '2', DATE);
    expect(typed.fields.day).toBe(12);
    const second = removeDigit(first.fields, first.buffer, 'day', DATE);
    expect(second.fields.day).toBeNull();
    expect(second.empty).toBe(false);
  });

  it('clears a buffered zero', () => {
    const zero = typeDigit(emptyFields(), null, 'day', '0', DATE);
    expect(removeDigit(zero.fields, zero.buffer, 'day', DATE)).toEqual({
      fields: emptyFields(),
      buffer: null,
      empty: false,
    });
  });

  it('clears AM/PM in one press', () => {
    expect(removeDigit(fields({ dayPeriod: 1 }), null, 'dayPeriod', TIME_12)).toEqual({
      fields: emptyFields(),
      buffer: null,
      empty: false,
    });
  });

  it('reports an already empty segment, so focus goes back', () => {
    for (const type of ['day', 'year', 'hour', 'dayPeriod'] as const) {
      expect(removeDigit(emptyFields(), null, type, TIME_12)).toEqual({
        fields: emptyFields(),
        buffer: null,
        empty: true,
      });
    }
  });
});

describe('values', () => {
  it('makes an ISO value only when every segment is set and the date is real', () => {
    const date = fields({ year: 2026, month: 3, day: 5 });
    expect(valueOf(date, DATE)).toBe('2026-03-05');
    expect(valueOf({ ...date, day: null }, DATE)).toBeNull();
    expect(valueOf(fields({ year: 2026, month: 2, day: 30 }), DATE)).toBeNull();
    const time = { ...date, hour: 14, minute: 7, second: 9 };
    expect(valueOf(time, DATE_MINUTE)).toBe('2026-03-05T14:07');
    expect(valueOf(time, { kind: 'date', granularity: 'second', hourCycle: 24 })).toBe(
      '2026-03-05T14:07:09',
    );
    expect(valueOf(time, { kind: 'date', granularity: 'hour', hourCycle: 24 })).toBe(
      '2026-03-05T14:00',
    );
    expect(valueOf(time, { kind: 'time', granularity: 'hour', hourCycle: 24 })).toBe('14:00');
    expect(valueOf(time, TIME_24)).toBe('14:07');
    expect(valueOf(time, TIME_SECOND)).toBe('14:07:09');
    expect(valueOf({ ...time, minute: null }, TIME_24)).toBeNull();
  });

  it('converts a 12 hour clock to 24 hours', () => {
    expect(valueOf(fields({ hour: 12, minute: 0, dayPeriod: 0 }), TIME_12)).toBe('00:00');
    expect(valueOf(fields({ hour: 12, minute: 0, dayPeriod: 1 }), TIME_12)).toBe('12:00');
    expect(valueOf(fields({ hour: 1, minute: 30, dayPeriod: 1 }), TIME_12)).toBe('13:30');
    expect(valueOf(fields({ hour: 11, minute: 59, dayPeriod: 0 }), TIME_12)).toBe('11:59');
  });

  it('constrains a day to its month on blur', () => {
    expect(constrainFields(fields({ year: 2026, month: 2, day: 30 })).day).toBe(28);
    expect(constrainFields(fields({ year: 2026, month: 4, day: 31 })).day).toBe(30);
    expect(constrainFields(fields({ year: 2024, month: 2, day: 29 })).day).toBe(29);
    expect(constrainFields(fields({ month: 2, day: 30 })).day).toBe(29);
    expect(constrainFields(fields({ day: 31 })).day).toBe(31);
  });

  it('fills fields from a value, and nothing from garbage', () => {
    expect(fieldsOf('2026-03-05T14:07:09', DATE_MINUTE_12)).toEqual(
      fields({ year: 2026, month: 3, day: 5, hour: 2, dayPeriod: 1, minute: 7 }),
    );
    expect(fieldsOf('2026-03-05', TIME_24)).toEqual(emptyFields());
    expect(fieldsOf('2026-03-05T25:00', DATE_MINUTE)).toEqual(emptyFields());
    expect(fieldsOf(null, DATE)).toEqual(emptyFields());
  });

  it('normalizes to the granularity', () => {
    expect(normalizeValue('2026-03-05T14:07:09', DATE_MINUTE)).toBe('2026-03-05T14:07');
    expect(
      normalizeValue('2026-03-05T14:07', { kind: 'date', granularity: 'second', hourCycle: 24 }),
    ).toBe('2026-03-05T14:07:00');
    expect(normalizeValue('14:07', TIME_SECOND)).toBe('14:07:00');
    expect(normalizeValue(42, DATE)).toBeNull();
  });

  it('is out of range before min or after max, with date and date-time bounds', () => {
    expect(isOutOfRange('2026-03-05', '2026-03-06')).toBe(true);
    expect(isOutOfRange('2026-03-05', '2026-03-05', '2026-03-05')).toBe(false);
    expect(isOutOfRange('2026-03-07', undefined, '2026-03-06')).toBe(true);
    expect(isOutOfRange('2026-03-05T10:00', '2026-03-05T10:30')).toBe(true);
    expect(isOutOfRange('2026-03-05T11:00', '2026-03-05T10:30', '2026-03-05T12:00')).toBe(false);
    expect(isOutOfRange('2026-03-05T12:01', undefined, '2026-03-05T12:00')).toBe(true);
    expect(isOutOfRange('2026-03-05')).toBe(false);
  });
});
