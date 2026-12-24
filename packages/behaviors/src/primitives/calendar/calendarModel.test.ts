// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// "the calendar model" cases are ported from UI SDK `test/calendar.test.ts`, re-expected for the
// `[start, null]` anchor value; the Zag override rows pin recon kernel-fit.md §4.2 (written fresh,
// behavior sources cited per row).
import { describe, expect, it } from '@rstest/core';

import { defined } from '../../tests/dom';
import {
  addMonthsTo,
  gridWeeks,
  isAllowedRange,
  isISOMonth,
  matchesDate,
  monthOf,
  monthToShow,
  moveDate,
  normalizeCalendarValue,
  pageMonth,
  pressRange,
  type RangeRules,
  rangeTo,
  selectedDates,
  visibleRange,
} from './calendarModel';

const single = { rtl: false, weekStartsOn: 0, first: '2026-10', months: 1 };

describe('the calendar model', () => {
  it('matchers name dates by data or by function', () => {
    const matchers = [
      '2026-10-24',
      { from: '2026-12-24', to: '2026-12-26' },
      { weekday: [0] },
      (date: string) => date.endsWith('-13'),
    ];
    expect(matchesDate('2026-10-24', matchers)).toBe(true);
    expect(matchesDate('2026-12-25', matchers)).toBe(true);
    expect(matchesDate('2026-10-18', matchers)).toBe(true);
    expect(matchesDate('2026-11-13', matchers)).toBe(true);
    expect(matchesDate('2026-10-16', matchers)).toBe(false);
    expect(matchesDate('2026-10-01', { before: '2026-10-02' })).toBe(true);
    expect(matchesDate('2026-10-01', { after: '2026-10-01' })).toBe(false);
    expect(matchesDate('2026-10-01', null)).toBe(false);
  });

  it('{ weekday: [0, 6] } matches weekends', () => {
    expect(matchesDate('2026-07-11', { weekday: [0, 6] })).toBe(true);
    expect(matchesDate('2026-07-12', { weekday: [0, 6] })).toBe(true);
    expect(matchesDate('2026-07-13', { weekday: [0, 6] })).toBe(false);
  });

  it('keys move by day, week, month and year, and stop at min and max', () => {
    expect(moveDate({ key: 'ArrowRight' }, '2026-10-31', single)).toBe('2026-11-01');
    expect(moveDate({ key: 'ArrowLeft' }, '2026-10-31', { ...single, rtl: true })).toBe(
      '2026-11-01',
    );
    expect(moveDate({ key: 'ArrowUp' }, '2026-10-01', single)).toBe('2026-09-24');
    expect(moveDate({ key: 'PageDown' }, '2026-01-31', single)).toBe('2026-02-28');
    expect(moveDate({ key: 'PageUp', shiftKey: true }, '2028-02-29', single)).toBe('2027-02-28');
    expect(moveDate({ key: 'ArrowDown' }, '2026-10-28', { ...single, max: '2026-10-30' })).toBe(
      '2026-10-30',
    );
    expect(moveDate({ key: 'a' }, '2026-10-28', single)).toBeUndefined();
  });

  it('a range starts, ends on either side of its start, and keeps its start through an end the rules refuse', () => {
    const rules: RangeRules = { allowUnavailable: false, unavailable: '2026-10-20', minDays: 2 };
    expect(pressRange(null, '2026-10-16', rules)).toEqual(['2026-10-16', null]);
    expect(pressRange(['2026-10-16', null], '2026-10-18', rules)).toEqual([
      '2026-10-16',
      '2026-10-18',
    ]);
    expect(pressRange(['2026-10-16', null], '2026-10-14', rules)).toEqual([
      '2026-10-14',
      '2026-10-16',
    ]);
    expect(pressRange(['2026-10-16', null], '2026-10-16', rules)).toEqual(['2026-10-16', null]);
    expect(pressRange(['2026-10-16', null], '2026-10-22', rules)).toEqual(['2026-10-16', null]);
    expect(
      pressRange(['2026-10-16', null], '2026-10-22', { ...rules, allowUnavailable: true }),
    ).toEqual(['2026-10-16', '2026-10-22']);
  });

  it('a press with a complete range starts a new one (Zag resetSelection, machine.mjs:398-401)', () => {
    const rules: RangeRules = { allowUnavailable: true };
    expect(pressRange(['2026-10-16', '2026-10-18'], '2026-10-01', rules)).toEqual([
      '2026-10-01',
      null,
    ]);
  });

  it('a range end keeps the time of a start that has one', () => {
    const rules: RangeRules = { allowUnavailable: true };
    expect(pressRange(['2026-10-16T09:30', null], '2026-10-18', rules)).toEqual([
      '2026-10-16T09:30',
      '2026-10-18',
    ]);
    expect(pressRange(['2026-10-16T09:30', null], '2026-10-14', rules)).toEqual([
      '2026-10-14',
      '2026-10-16T09:30',
    ]);
  });

  it('rangeTo sorts its ends, and refuses lengths and bounds the rules forbid', () => {
    const rules: RangeRules = { allowUnavailable: true, maxDays: 3 };
    expect(rangeTo('2026-10-16', '2026-10-14', rules)).toEqual(['2026-10-14', '2026-10-16']);
    expect(rangeTo('2026-10-16', '2026-10-19', rules)).toBeNull();
    expect(rangeTo('2026-10-16', '2026-10-18', { ...rules, max: '2026-10-17' })).toBeNull();
    expect(rangeTo('2026-10-16', '2026-10-14', { ...rules, min: '2026-10-15' })).toBeNull();
  });

  it('checks a range ending on the last date (9999-12-31) for unavailable days once each', () => {
    const seen: string[] = [];
    const unavailable = (date: string) => {
      seen.push(date);
      if (seen.length > 10) throw new Error('the walk does not stop at the end');
      return false;
    };
    const rules: RangeRules = { allowUnavailable: false, unavailable };
    expect(isAllowedRange('9999-12-30', '9999-12-31', rules)).toBe(true);
    expect(seen).toEqual(['9999-12-30', '9999-12-31']);
  });

  it('allowUnavailable false refuses a span holding an unavailable day and keeps the anchor; true accepts it (OB-C5)', () => {
    const weekends = { weekday: [0, 6] };
    const refuse: RangeRules = { allowUnavailable: false, unavailable: weekends };
    expect(isAllowedRange('2026-07-10', '2026-07-13', refuse)).toBe(false);
    expect(pressRange(['2026-07-10', null], '2026-07-13', refuse)).toEqual(['2026-07-10', null]);
    expect(isAllowedRange('2026-07-13', '2026-07-17', refuse)).toBe(true);
    const accept: RangeRules = { allowUnavailable: true, unavailable: weekends };
    expect(pressRange(['2026-07-10', null], '2026-07-13', accept)).toEqual([
      '2026-07-10',
      '2026-07-13',
    ]);
  });

  it('outside days are hidden only between the months shown', () => {
    const options = { weekStartsOn: 0, fixedWeeks: false, months: 2 };
    const left = gridWeeks('2026-07', { ...options, offset: 0 });
    const right = gridWeeks('2026-08', { ...options, offset: 1 });
    expect(
      defined(left[0])
        .slice(0, 4)
        .map(cell => cell.hidden),
    ).toEqual([false, false, false, false]);
    expect(defined(left[0])[0]).toEqual({ date: '2026-06-28', outside: true, hidden: false });
    expect(defined(left.at(-1)).at(-1)).toEqual({
      date: '2026-08-01',
      outside: true,
      hidden: true,
    });
    expect(
      defined(right[0])
        .filter(cell => cell.hidden)
        .map(cell => cell.date),
    ).toEqual(['2026-07-26', '2026-07-27', '2026-07-28', '2026-07-29', '2026-07-30', '2026-07-31']);
    expect(defined(right.at(-1)).filter(cell => cell.outside && !cell.hidden).length).toBe(5);
    const one = gridWeeks('2026-07', { ...options, months: 1, offset: 0 });
    expect(one.flat().some(cell => cell.hidden)).toBe(false);
    expect(defined(one.at(-1)).at(-1)).toEqual({
      date: '2026-08-01',
      outside: true,
      hidden: false,
    });
  });

  it('visibleRange spans the first day of the first month to the last of the last', () => {
    expect(visibleRange('2026-07', 1)).toEqual(['2026-07-01', '2026-07-31']);
    expect(visibleRange('2026-12', 2)).toEqual(['2026-12-01', '2027-01-31']);
  });

  it('months read, add and validate as YYYY-MM', () => {
    expect(monthOf('2026-07-08')).toBe('2026-07');
    expect(addMonthsTo('2026-12', 1)).toBe('2027-01');
    expect(addMonthsTo('2026-01', -1)).toBe('2025-12');
    expect(isISOMonth('2026-07')).toBe(true);
    expect(isISOMonth('2026-13')).toBe(false);
    expect(isISOMonth('2026-7')).toBe(false);
    expect(isISOMonth(202607)).toBe(false);
  });
});

describe('values', () => {
  it('a range keeps its null end, and a wrong shape reads as nothing', () => {
    expect(normalizeCalendarValue('range', ['2026-07-10', null])).toEqual(['2026-07-10', null]);
    expect(normalizeCalendarValue('range', ['2026-07-12', '2026-07-10'])).toEqual([
      '2026-07-10',
      '2026-07-12',
    ]);
    expect(normalizeCalendarValue('range', '2026-10-16')).toBeNull();
    expect(normalizeCalendarValue('range', [null, '2026-07-10'])).toBeNull();
    expect(normalizeCalendarValue('range', ['2026-07-10', 'nope'])).toBeNull();
    expect(normalizeCalendarValue('multiple', '2026-10-16')).toEqual(['2026-10-16']);
    expect(normalizeCalendarValue('multiple', ['2026-07-08', '2026-07-08'])).toEqual([
      '2026-07-08',
    ]);
    expect(normalizeCalendarValue('single', 'garbage')).toBeNull();
  });

  it('a value with a time is kept, and dates compare by day', () => {
    expect(normalizeCalendarValue('single', '2026-06-15T14:30')).toBe('2026-06-15T14:30');
    expect(normalizeCalendarValue('range', ['2026-06-16T08:00', '2026-06-15T14:30'])).toEqual([
      '2026-06-15T14:30',
      '2026-06-16T08:00',
    ]);
    expect(selectedDates(['2026-06-16', '2026-06-15T14:30', '2026-06-15T25:00'])).toEqual([
      '2026-06-15T14:30',
      '2026-06-16',
    ]);
    expect(selectedDates('2026-06-15T14:30:05')).toEqual(['2026-06-15T14:30:05']);
  });
});

describe('Zag overrides (recon kernel-fit.md §4.2)', () => {
  // Behavior: Zag focusSectionStart / focusSectionEnd (date-picker.machine.mjs:912-919), OB-C1 copied.
  it('Home and End go to the ends of the visible range', () => {
    const july = { ...single, first: '2026-07' };
    expect(moveDate({ key: 'Home' }, '2026-07-16', july)).toBe('2026-07-01');
    expect(moveDate({ key: 'End' }, '2026-07-16', july)).toBe('2026-07-31');
    const range = { ...july, months: 2 };
    expect(moveDate({ key: 'Home' }, '2026-08-16', range)).toBe('2026-07-01');
    expect(moveDate({ key: 'End' }, '2026-07-02', range)).toBe('2026-08-31');
    expect(moveDate({ key: 'Home' }, '2026-07-16', { ...july, min: '2026-07-05' })).toBe(
      '2026-07-05',
    );
  });

  // Behavior: Zag focusPreviousPage / getUnitDuration (pagination.mjs:129-176), day clamped.
  it('Page Up and Down move a month, with Shift a year, keeping the day within the month', () => {
    expect(moveDate({ key: 'PageUp' }, '2026-03-31', single)).toBe('2026-02-28');
    expect(moveDate({ key: 'PageUp', shiftKey: true }, '2026-03-31', single)).toBe('2025-03-31');
    expect(moveDate({ key: 'PageDown', shiftKey: true }, '2026-03-31', single)).toBe('2027-03-31');
  });

  // Behavior: Zag getAdjustedDateFn alignStart / alignEnd (date-utils/pagination.mjs:9-29).
  it('leaving the visible range forward aligns the target month first, backward last', () => {
    const to = moveDate({ key: 'ArrowRight' }, '2026-07-31', { ...single, first: '2026-07' });
    expect(to).toBe('2026-08-01');
    expect(monthToShow(defined(to), '2026-07', 1)).toBe('2026-08');
    expect(monthToShow('2026-08-15', '2026-07', 2)).toBe('2026-07');
    expect(monthToShow('2026-09-01', '2026-07', 2)).toBe('2026-09');
    const back = moveDate({ key: 'ArrowLeft' }, '2026-07-01', { ...single, first: '2026-07' });
    expect(back).toBe('2026-06-30');
    expect(monthToShow(defined(back), '2026-07', 2)).toBe('2026-05');
    expect(monthToShow('2026-06-30', '2026-07', 1)).toBe('2026-06');
  });

  // Behavior: Zag setFocusedValue constrainValue (date-picker.machine.mjs:1183-1195).
  it('every move is clamped to min and max', () => {
    const bounded = { ...single, first: '2026-07', min: '2026-07-03', max: '2026-07-29' };
    expect(moveDate({ key: 'ArrowLeft' }, '2026-07-03', bounded)).toBe('2026-07-03');
    expect(moveDate({ key: 'ArrowUp' }, '2026-07-05', bounded)).toBe('2026-07-03');
    expect(moveDate({ key: 'PageDown' }, '2026-07-15', bounded)).toBe('2026-07-29');
    expect(moveDate({ key: 'End' }, '2026-07-15', bounded)).toBe('2026-07-29');
  });

  // Behavior: Zag focusNextPage / focusPreviousPage (date-picker.machine.mjs:888-911).
  it('Previous and Next step a page: one month single, two in range', () => {
    expect(pageMonth('2026-07', 1, 1)).toBe('2026-08');
    expect(pageMonth('2026-07', 1, -1)).toBe('2026-06');
    expect(pageMonth('2026-07', 2, 1)).toBe('2026-09');
    expect(pageMonth('2026-01', 2, -1)).toBe('2025-11');
  });

  it('without fixed weeks, a month has as many rows as it spans (Sunday start)', () => {
    const rows = (month: string) =>
      gridWeeks(month, { weekStartsOn: 0, fixedWeeks: false, offset: 0, months: 1 }).length;
    expect(rows('2026-02')).toBe(4);
    expect(rows('2026-03')).toBe(5);
    expect(rows('2026-08')).toBe(6);
    expect(
      gridWeeks('2026-02', { weekStartsOn: 0, fixedWeeks: true, offset: 0, months: 1 }).length,
    ).toBe(6);
  });
});
