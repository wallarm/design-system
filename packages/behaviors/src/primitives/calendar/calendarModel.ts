// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The calendar's decisions as pure functions of plain values: which dates a
// matcher names, what a key press moves to, what a press selects, and which
// cells a month's grid shows. The primitive calls them; tests call them
// without a DOM.
//
// Modified: `normalizeValue` is `normalizeCalendarValue` (the date-input model
// exports a `normalizeValue`); values accept `ISODateTime` and compare by
// `dateOf`; a range is `[start, end | null]` with `[start, null]` as the
// anchor state (Zag's partial value), so `pressRange` maps a value to a value;
// `RangeRules` takes `min` / `max` / `unavailable` as data. The Zag overrides
// (Home/End, month alignment, paging, hidden outside days) are written fresh
// from recon kernel-fit.md §4.2 and cite their behavior sources.
import {
  addDays,
  addMonths,
  addYears,
  clampDate,
  daysBetween,
  type ISODate,
  isISODate,
  monthGrid,
  weekday,
} from '../../date/plainDate';
import { dateOf, type ISODateTime, isISOTime } from '../../date/time';

/**
 * A month as `YYYY-MM`, like `"2026-10"`, which is what `<input type="month">` submits.
 * @stable
 */
type ISOMonth = string;

/**
 * How many dates a calendar selects: one, any number, or a range from a start to an end.
 * @stable
 */
type CalendarMode = 'single' | 'multiple' | 'range';

/**
 * A range: its start and its end, `null` while only the start is picked. A value with a time keeps it.
 * @stable
 */
type CalendarRangeValue = [start: ISODate | ISODateTime, end: ISODate | ISODateTime | null];

/**
 * A calendar's value for each mode: an ISO date (a local date-time keeps its time), a sorted list
 * of them, or a range. `null` when nothing is selected.
 * @stable
 */
type CalendarValue<M extends CalendarMode = CalendarMode> = M extends 'multiple'
  ? ISODate[]
  : M extends 'range'
    ? CalendarRangeValue | null
    : ISODate | ISODateTime | null;

/**
 * Dates a calendar shouldn't let anyone pick, as data or a function: an ISO
 * date, `{ from, to }` for the dates between two, inclusive, `{ weekday: [0, 6] }`
 * for weekends (0 is Sunday), `{ before: date }`, `{ after: date }`, a
 * function, or a list of any of these.
 * @stable
 */
type DateMatcher =
  | ISODate
  | { from: ISODate; to: ISODate }
  | { weekday: readonly number[] }
  | { before: ISODate }
  | { after: ISODate }
  | ((date: ISODate) => boolean);

/**
 * One or more `DateMatcher`s.
 * @stable
 */
type DateMatchers = DateMatcher | readonly DateMatcher[];

const isMatcherList = (matchers: DateMatchers): matchers is readonly DateMatcher[] =>
  Array.isArray(matchers);

/** Whether `date` is one of the dates `matchers` name. */
function matchesDate(date: ISODate, matchers: DateMatchers | null | undefined) {
  if (!matchers) return false;
  const list: readonly DateMatcher[] = isMatcherList(matchers) ? matchers : [matchers];
  return list.some(matcher => matchesOne(date, matcher));
}

function matchesOne(date: ISODate, matcher: DateMatcher) {
  if (typeof matcher === 'string') return date === matcher;
  if (typeof matcher === 'function') return matcher(date);
  if ('from' in matcher) return date >= matcher.from && date <= matcher.to;
  if ('weekday' in matcher) return matcher.weekday.includes(weekday(date));
  if ('before' in matcher) return date < matcher.before;
  return date > matcher.after;
}

/**
 * The month a date is in.
 * @experimental
 */
const monthOf = (date: ISODate): ISOMonth => date.slice(0, 7);

/** The month `months` months after `month`, or before when negative. */
const addMonthsTo = (month: ISOMonth, months: number) => monthOf(addMonths(`${month}-01`, months));

/**
 * Whether a value is a month, like `"2026-10"`.
 * @stable
 */
const isISOMonth = (value: unknown): value is ISOMonth =>
  typeof value === 'string' && /^\d{4}-\d{2}$/.test(value) && isISODate(`${value}-01`);

// An ISO date, or a local date-time `YYYY-MM-DDTHH:mm[:ss]`.
const isCalendarDate = (value: unknown): value is ISODate | ISODateTime => {
  if (typeof value !== 'string') return false;
  const [date, time, rest] = value.split('T');
  return isISODate(date) && (time === undefined || (rest === undefined && isISOTime(time)));
};

const byDay = (a: string, b: string) => {
  const left = dateOf(a);
  const right = dateOf(b);
  return left < right ? -1 : left > right ? 1 : 0;
};

/** The dates a value selects, sorted by day. A range gives its ends; a date-time keeps its time. */
function selectedDates(value: unknown): (ISODate | ISODateTime)[] {
  if (typeof value === 'string') return isCalendarDate(value) ? [value] : [];
  if (!Array.isArray(value)) return [];
  return value.filter(isCalendarDate).sort(byDay);
}

/** A value read for a mode, so a controlled value of the wrong shape can't break the calendar. */
function normalizeCalendarValue(mode: CalendarMode, value: unknown): CalendarValue | null {
  return mode === 'multiple'
    ? [...new Set(selectedDates(value))]
    : normalizeOneOrRange(mode, value);
}

/** `normalizeCalendarValue` for the modes with one value: a date or a range. */
function normalizeOneOrRange(
  mode: 'single' | 'range',
  value: unknown,
): CalendarValue<'single' | 'range'> {
  if (mode === 'single') return selectedDates(value)[0] ?? null;
  if (!Array.isArray(value) || value.length !== 2) return null;
  const [start, end]: unknown[] = value;
  if (!isCalendarDate(start)) return null;
  if (end === null) return [start, null];
  if (!isCalendarDate(end)) return null;
  return byDay(start, end) > 0 ? [end, start] : [start, end];
}

/**
 * The rules a range must follow, from the calendar's options: its bounds, its unavailable dates,
 * whether it may span them, and its length in days.
 */
type RangeRules = {
  min?: ISODate | null;
  max?: ISODate | null;
  unavailable?: DateMatchers | null;
  /** Whether a range may hold unavailable dates. */
  allowUnavailable: boolean;
  minDays?: number;
  maxDays?: number;
};

/** Whether `start` to `end` is a range the rules allow. Lengths count both ends: a day to itself is 1. */
function isAllowedRange(start: ISODate, end: ISODate, rules: RangeRules) {
  if ((rules.min && start < rules.min) || (rules.max && end > rules.max)) return false;
  const length = daysBetween(start, end) + 1;
  if (rules.minDays !== undefined && length < rules.minDays) return false;
  if (rules.maxDays !== undefined && length > rules.maxDays) return false;
  if (rules.allowUnavailable || !rules.unavailable) return true;
  // `addDays` clamps at 9999-12-31, so the walk stops on `end` rather than past it.
  for (let date = start; date <= end; date = addDays(date, 1)) {
    if (matchesDate(date, rules.unavailable)) return false;
    if (date === end) break;
  }
  return true;
}

/** The range from `anchor` to `date`, whichever comes first, or null when the rules don't allow it. */
function rangeTo(anchor: ISODate, date: ISODate, rules: RangeRules): [ISODate, ISODate] | null {
  const range: [ISODate, ISODate] = date < anchor ? [date, anchor] : [anchor, date];
  return isAllowedRange(range[0], range[1], rules) ? range : null;
}

/**
 * What a press on `date` does to a range: with no value or a complete one, it starts a new range
 * (`[date, null]`, Zag `resetSelection`). With a start, any date ends it, the earlier of the two
 * starting it, if the rules allow; one they don't allow keeps the start (OB-C5). The start keeps
 * its time.
 */
function pressRange(
  value: CalendarRangeValue | null,
  date: ISODate,
  rules: RangeRules,
): CalendarRangeValue {
  if (!value || value[1] !== null) return [date, null];
  const anchor = value[0];
  if (!rangeTo(dateOf(anchor), date, rules)) return value;
  return date < dateOf(anchor) ? [date, anchor] : [anchor, date];
}

type MoveOptions = {
  rtl: boolean;
  weekStartsOn: number;
  /** The first visible month. */
  first: ISOMonth;
  /** How many months are visible. */
  months: number;
  min?: ISODate | null;
  max?: ISODate | null;
};

/** Where a key moves focus from `from`, before clamping, or undefined for a key the grid doesn't use. */
function dateForKey(
  event: { key: string; shiftKey?: boolean },
  from: ISODate,
  options: MoveOptions,
) {
  const back = options.rtl ? 1 : -1;
  switch (event.key) {
    case 'ArrowLeft':
      return addDays(from, back);
    case 'ArrowRight':
      return addDays(from, -back);
    case 'ArrowUp':
      return addDays(from, -7);
    case 'ArrowDown':
      return addDays(from, 7);
    // Behavior: Zag focusSectionStart / focusSectionEnd (date-picker.machine.mjs:912-919): the
    // visible range's ends, not the week's (OB-C1 copied, R174).
    case 'Home':
      return visibleRange(options.first, options.months)[0];
    case 'End':
      return visibleRange(options.first, options.months)[1];
    // Behavior: Zag getUnitDuration (date-utils/pagination.mjs:129-176): one month, Shift a year.
    case 'PageUp':
      return event.shiftKey ? addYears(from, -1) : addMonths(from, -1);
    case 'PageDown':
      return event.shiftKey ? addYears(from, 1) : addMonths(from, 1);
    default:
      return undefined;
  }
}

/** A key's move, kept within `min` and `max`. Undefined when the key isn't the grid's. */
function moveDate(
  event: { key: string; shiftKey?: boolean },
  from: ISODate,
  options: MoveOptions,
): ISODate | undefined {
  const to = dateForKey(event, from, options);
  return to === undefined ? undefined : clampDate(to, options.min, options.max);
}

/**
 * The first visible month that shows `date`, given the months shown now: unchanged when it's
 * already in view; forward past the end, its month becomes the first; backward before the start,
 * its month becomes the last.
 */
// Behavior: Zag getAdjustedDateFn alignStart / alignEnd (date-utils/pagination.mjs:9-29).
function monthToShow(date: ISODate, first: ISOMonth, count: number): ISOMonth {
  const target = monthOf(date);
  if (target < first) return addMonthsTo(target, -(count - 1));
  if (target > addMonthsTo(first, count - 1)) return target;
  return first;
}

/** The first visible month after Previous (-1) or Next (1): a whole page of `months`. */
// Behavior: Zag focusNextPage / focusPreviousPage (date-picker.machine.mjs:888-911).
const pageMonth = (first: ISOMonth, months: number, direction: 1 | -1) =>
  addMonthsTo(first, direction * months);

/**
 * A cell of a month grid: its date, and whether it belongs to the months around the grid's.
 * @stable
 */
type CalendarCell = {
  /** The cell's ISO date. */
  date: ISODate;
  /** Whether the date is in the month before or after the grid's (display-only). */
  outside: boolean;
  /** Whether the cell shows nothing: an outside date another visible month already shows. */
  hidden: boolean;
};

/**
 * The weeks of the visible month at `offset` of `months`. Days of the months around it show only
 * at the outer edges of the visible months, since a date appears once on screen: the first
 * month's leading days and the last month's trailing ones.
 */
function gridWeeks(
  month: ISOMonth,
  options: { weekStartsOn: number; fixedWeeks: boolean; offset: number; months: number },
): CalendarCell[][] {
  const start = `${month}-01`;
  return monthGrid(start, options).map(week =>
    week.map(date => {
      const outside = monthOf(date) !== month;
      const hidden =
        outside && (date < start ? options.offset !== 0 : options.offset !== options.months - 1);
      return { date, outside, hidden };
    }),
  );
}

/** The first and last dates a calendar shows. */
function visibleRange(first: ISOMonth, count: number): [ISODate, ISODate] {
  return [`${first}-01`, addDays(`${addMonthsTo(first, count)}-01`, -1)];
}

export {
  addMonthsTo,
  type CalendarCell,
  type CalendarMode,
  type CalendarRangeValue,
  type CalendarValue,
  type DateMatcher,
  type DateMatchers,
  gridWeeks,
  type ISOMonth,
  isAllowedRange,
  isISOMonth,
  matchesDate,
  monthOf,
  monthToShow,
  moveDate,
  normalizeCalendarValue,
  normalizeOneOrRange,
  pageMonth,
  pressRange,
  type RangeRules,
  rangeTo,
  selectedDates,
  visibleRange,
};
