// The DS segment layout, text and hour cycle the lab DateInput / TimeInput pass to the kernel
// (spec §3.2 "Shared lab pieces"; DS TemporalSegmentGroup / TemporalSegment).
import { describe, expect, it } from '@rstest/core';
import {
  type DateInputFormat,
  type DateInputGranularity,
  type DateInputSegmentData,
  dateInput,
  type EditableType,
  type HourCycle,
} from '@wallarm-org/behaviors';

import { dsLayout, dsLayouts, dsSegmentText, resolveHourCycle } from './dsLayout';

const typesFor = (granularity: DateInputGranularity, hourCycle: HourCycle): EditableType[] => {
  const types: EditableType[] = ['year', 'month', 'day'];
  if (granularity === 'day') return types;
  types.push('hour');
  if (granularity !== 'hour') types.push('minute');
  if (granularity === 'second') types.push('second');
  if (hourCycle === 12) types.push('dayPeriod');
  return types;
};

const format = (
  granularity: DateInputGranularity,
  hourCycle: HourCycle,
  locale = 'en-US',
  kind: 'date' | 'time' = 'date',
): DateInputFormat => ({ kind, granularity, hourCycle, locale });

/** `type:text@origin`, literals quoted. */
const show = (items: ReturnType<typeof dsLayout>) =>
  items
    .map(item =>
      item.type === 'literal' ? `'${item.text}'@${item.origin}` : `${item.type}@${item.origin}`,
    )
    .join(' ');

const DAY_FIRST = "day@ds ' '@ds month@ds ', '@ds year@ds";
const MONTH_FIRST = "month@ds ' '@ds day@ds ', '@ds year@ds";

describe('dsLayout', () => {
  const rows: [DateInputGranularity, HourCycle, string][] = [
    ['day', 24, ''],
    ['day', 12, ''],
    ['hour', 24, " ' '@ds hour@locale"],
    ['hour', 12, " ' '@ds hour@locale ' '@locale dayPeriod@locale"],
    ['minute', 24, " ' '@ds hour@locale ':'@locale minute@locale"],
    ['minute', 12, " ' '@ds hour@locale ':'@locale minute@locale ' '@locale dayPeriod@locale"],
    ['second', 24, " ' '@ds hour@locale ':'@locale minute@locale ':'@locale second@locale"],
    [
      'second',
      12,
      " ' '@ds hour@locale ':'@locale minute@locale ':'@locale second@locale ' '@locale dayPeriod@locale",
    ],
  ];
  for (const [granularity, hourCycle, time] of rows) {
    it(`${granularity} h${hourCycle}: day-first and month-first, en-US time items`, () => {
      const types = typesFor(granularity, hourCycle);
      const f = format(granularity, hourCycle);
      expect(show(dsLayout('day-first', types, f))).toBe(DAY_FIRST + time);
      expect(show(dsLayout('month-first', types, f))).toBe(MONTH_FIRST + time);
    });
  }

  it('a time alone keeps the locale layout, every literal locale (en-US hh:mm AM, en-GB HH:mm)', () => {
    const time12 = format('minute', 12, 'en-US', 'time');
    expect(show(dsLayout('day-first', ['hour', 'minute', 'dayPeriod'], time12))).toBe(
      "hour@locale ':'@locale minute@locale ' '@locale dayPeriod@locale",
    );
    const time24 = format('minute', 24, 'en-GB', 'time');
    expect(show(dsLayout('month-first', ['hour', 'minute'], time24))).toBe(
      "hour@locale ':'@locale minute@locale",
    );
  });

  it('keeps the AM/PM item a ko-KR 12 hour clock writes before the hour (OB-DI17 fix)', () => {
    const items = dsLayout('day-first', typesFor('minute', 12), format('minute', 12, 'ko-KR'));
    const time = items.slice(6).map(item => item.type);
    expect(items[5]).toEqual({ type: 'literal', text: ' ', origin: 'ds' });
    expect(time[0]).toBe('dayPeriod');
    expect(time).toEqual(['dayPeriod', 'literal', 'hour', 'literal', 'minute']);
  });

  it('drops bidi marks from every literal', () => {
    for (const locale of ['ar-EG', 'he-IL', 'fa-IR', 'en-US', 'ko-KR']) {
      const items = dsLayout('day-first', typesFor('second', 12), format('second', 12, locale));
      for (const item of items) expect(item.text).not.toMatch(/[⁦-⁩‎‏]/);
    }
  });

  it('dsLayouts are the two orders as stable functions', () => {
    const f = format('minute', 24);
    const types = typesFor('minute', 24);
    expect(dsLayouts['day-first'](types, f)).toEqual(dsLayout('day-first', types, f));
    expect(dsLayouts['month-first'](types, f)).toEqual(dsLayout('month-first', types, f));
  });
});

const segment = (over: Partial<DateInputSegmentData>): DateInputSegmentData => ({
  type: 'day',
  text: '',
  placeholder: false,
  value: null,
  min: 1,
  max: 31,
  editable: true,
  ...over,
});

describe('dsSegmentText', () => {
  it('an English short month whatever the locale (OB-D7 / OB-DI16)', () => {
    expect(dsSegmentText(segment({ type: 'month', text: '02', value: 2 }))).toBe('Feb');
    expect(dsSegmentText(segment({ type: 'month', text: '12', value: 12 }))).toBe('Dec');
  });

  it('a day without its leading zero; what is being typed as typed', () => {
    expect(dsSegmentText(segment({ text: '05', value: 5 }))).toBe('5');
    expect(dsSegmentText(segment({ text: '15', value: 15 }))).toBe('15');
    expect(dsSegmentText(segment({ text: '0', value: null }))).toBe('0');
  });

  it('a time digit being typed shows padded, as react-aria (probe: hour 1 → 01, minute 3 → 03)', () => {
    expect(dsSegmentText(segment({ type: 'hour', text: '1', value: 1 }))).toBe('01');
    expect(dsSegmentText(segment({ type: 'hour', text: '0', value: null }))).toBe('00');
    expect(dsSegmentText(segment({ type: 'minute', text: '3', value: 3 }))).toBe('03');
    expect(dsSegmentText(segment({ type: 'second', text: '4', value: 4 }))).toBe('04');
    expect(dsSegmentText(segment({ type: 'minute', text: '––', placeholder: true }))).toBe('––');
    expect(dsSegmentText(segment({ type: 'year', text: '2', value: 2 }))).toBe('2');
  });

  it('a year without padding zeros, as react-aria `year: numeric` (oracle D7: 20 ↑ → 21)', () => {
    expect(dsSegmentText(segment({ type: 'year', text: '0021', value: 21 }))).toBe('21');
    expect(dsSegmentText(segment({ type: 'year', text: '2026', value: 2026 }))).toBe('2026');
    expect(dsSegmentText(segment({ type: 'year', text: '0', value: null }))).toBe('0');
  });

  it('an upper-case AM/PM; other segments and placeholders unchanged', () => {
    expect(dsSegmentText(segment({ type: 'dayPeriod', text: 'pm', value: 1 }))).toBe('PM');
    expect(dsSegmentText(segment({ type: 'hour', text: '09', value: 9 }))).toBe('09');
    expect(dsSegmentText(segment({ type: 'month', text: 'mm', placeholder: true }))).toBe('mm');
    expect(dsSegmentText(segment({ text: 'dd', placeholder: true }))).toBe('dd');
  });

  it('placeholders: the kernel letters lower-cased (ru-RU дд/мм/гггг; ja-JP English letters)', () => {
    const placeholders = (locale: string) =>
      dateInput
        .create({ locale, layout: dsLayouts['day-first'], segmentText: dsSegmentText }, 'p')
        .api.segments.filter(item => item.editable)
        .map(item => item.text);
    expect(placeholders('ru-RU')).toEqual(['дд', 'мм', 'гггг']);
    expect(placeholders('en-US')).toEqual(['dd', 'mm', 'yyyy']);
    // react-stately writes 年 / 月 / 日 here: an oracle item named in API.md.
    expect(placeholders('ja-JP')).toEqual(['dd', 'mm', 'yyyy']);
  });

  it('the month name of a value under ru-RU is still English', () => {
    const segments = dateInput.create(
      {
        locale: 'ru-RU',
        defaultValue: '2026-02-05',
        layout: dsLayouts['day-first'],
        segmentText: dsSegmentText,
      },
      'v',
    ).api.segments;
    expect(segments.map(item => item.text).join('')).toBe('5 Feb, 2026');
  });
});

describe('resolveHourCycle', () => {
  it('the provider wins, else the locale, else en-US', () => {
    expect(resolveHourCycle(24, 'en-US')).toBe(24);
    expect(resolveHourCycle(12, 'ru-RU')).toBe(12);
    expect(resolveHourCycle(undefined, 'ru-RU')).toBe(24);
    expect(resolveHourCycle(undefined, 'en-US')).toBe(12);
    expect(resolveHourCycle(undefined, null)).toBe(12);
  });
});
