// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// A month grid (or several) to pick a date or a range from. Values are ISO strings: a date
// `YYYY-MM-DD` (a local date-time `YYYY-MM-DDTHH:mm[:ss]` keeps its time), a range
// `[start, end | null]`, `null` for none; a month is `YYYY-MM`.
//
// Modified from UI SDK's `calendar-api.ts` / `calendar.ts`: the controller, `multiple` mode,
// `deselectable`, `minDays` / `maxDays`, the month and year selects, `onFocusedChange` and
// `onAnchorChange` are not ported; the range start is the value's `[start, null]` (emitted) instead
// of a separate anchor; a day is a `td` gridcell with a `div[role=button]` trigger that takes focus;
// `month` stays `null` until set and resolves from the value or today; the stop is the calendar's
// own `focused` date; `today` refreshes on visibility, on open and on focus in a grid. The Zag
// (DS oracle) behaviors are written fresh and cite their sources. A pointer moves the stop with the
// range preview (Zag), so the preview ends when the pointer leaves the days instead of going back
// to the focused day (UI SDK ca6308f4), which would be the last day pointed at.
// Re-synced at c0159a7b: `weekdayFormat` (29dd15f0), today's month clamped to `min` and `max`
// when nothing sets the month (7a875ae3), and days past `min` and `max` take no focus (0410825d).

import { createRovingFocus } from '../../behaviors/focus-and-keys/rovingFocus';
import { announce } from '../../behaviors/platform/announce';
import { dateFormatter, formatDate, monthNames, todayDate, weekdayNames } from '../../date/format';
import {
  addDays,
  addMonths,
  clampDate,
  type ISODate,
  isISODate,
  weekday,
} from '../../date/plainDate';
import { dateOf, type ISODateTime, type TimeParts, timeParts, withTime } from '../../date/time';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';
import { bindPageLocale, localeOf } from '../../text/locale';
import {
  addMonthsTo,
  type CalendarCell,
  type CalendarRangeValue,
  type DateMatchers,
  gridWeeks,
  type ISOMonth,
  isISOMonth,
  type CalendarValue as ModelValue,
  matchesDate,
  monthOf,
  monthToShow,
  moveDate,
  normalizeCalendarValue,
  pageMonth,
  pressRange,
  type RangeRules,
  rangeTo,
  visibleRange,
} from './calendarModel';

/**
 * Why the value wants to change.
 * @experimental
 */
export type CalendarValueReason =
  | 'item-press'
  | 'preset-press'
  | 'shortcut'
  | 'input-change'
  | 'step-key'
  | 'paste'
  | 'clear-press'
  | 'imperative';

/**
 * Why the first visible month wants to change. A day press never turns it (outside days have no trigger).
 * @experimental
 */
export type CalendarMonthReason =
  | 'previous-press'
  | 'next-press'
  | 'list-navigation'
  | 'action'
  | 'preset-press'
  | 'input-change'
  | 'imperative';

/**
 * A single date (a date-time keeps its time) or a range; `null` for none.
 * @stable
 */
export type CalendarValue = ModelValue<'single' | 'range'>;

/**
 * How a calendar writes its weekday headers: `"narrow"` (S), `"short"` (Sun), `"long"` (Sunday)
 * or `"two-letter"` (Su).
 * @stable
 */
export type CalendarWeekdayFormat = 'narrow' | 'short' | 'long' | 'two-letter';

/** @stable */
export interface CalendarOptions {
  /** One date, or a range from a start to an end. Default `'single'`. */
  mode?: 'single' | 'range';
  /** Pass it to control the value. A range is `[start, null]` while its end is being picked. */
  value?: CalendarValue | null;
  /** The value at first, uncontrolled. */
  defaultValue?: CalendarValue | null;
  /** After every pick, a range's start too. `details.cancel()` keeps the value. */
  onValueChange?: (
    value: CalendarValue | null,
    details: ChangeDetails<CalendarValueReason>,
  ) => void;
  /** The first visible month. Default: the value's, else today's, once connected. */
  month?: ISOMonth;
  /** The first visible month at first, uncontrolled. */
  defaultMonth?: ISOMonth;
  /** Called before the visible month changes; `details.cancel()` keeps it. */
  onMonthChange?: (month: ISOMonth, details: ChangeDetails<CalendarMonthReason>) => void;
  /** The earliest date that can be picked. */
  min?: ISODate;
  /** The latest date that can be picked. */
  max?: ISODate;
  /** Dates that can't be picked; they stay focusable. */
  unavailable?: DateMatchers;
  /** Whether a range may span unavailable dates. Default `true` (Zag). */
  allowUnavailable?: boolean;
  /** How many months show side by side. Default 1. */
  months?: number;
  /** Previous / Next turn a whole page of `months` (Zag); the only value. */
  pageBy?: 'page';
  /** The first day of the week, 0 for Sunday. Default 0. */
  weekStartsOn?: number;
  /**
   * How the weekday headers are written: "S", "Sun", "Sunday", or "Su" with `two-letter`. Where
   * two letters would repeat, like when every short name starts the same, `two-letter` shows the
   * short names. Default `'short'`.
   */
  weekdayFormat?: CalendarWeekdayFormat;
  /** The language of the labels. Default: the page's, once connected (`'en-US'` before). */
  locale?: string;
  /** The zone "today" is read in. Default: the runtime's. */
  timeZone?: string;
  /** Today, instead of reading the clock on connect. */
  today?: ISODate;
  /** Six weeks in every month. Default false (Zag: as many rows as the month needs). */
  fixedWeeks?: boolean;
  /** Days of the months around show at the outer edges. Default true. */
  showOutsideDays?: boolean;
  /** Dates stay focusable and the months turn, but nothing picks a date. */
  readOnly?: boolean;
  /** Disables every date and the month buttons. */
  disabled?: boolean;
  /**
   * Single mode: a date-only write (a pick, a preset, `setValue`) gets a time, the value's,
   * else the last one seen, else 00:00 (DS `showTime`). Default false.
   */
  timed?: boolean;
  /** Runs once a pick completes the value: a single date, or a range's end. */
  picked?: (value: CalendarValue) => void;
}

/** @stable */
export type CalendarState = {
  mode: 'single' | 'range';
  value: CalendarValue | null;
  /** The first visible month as set; `null` until set, read through `visibleMonth`. */
  month: ISOMonth | null;
  /** The date with the tab stop, as last moved; `null` until a move. */
  focused: ISODate | null;
  /** The date a range's end would be, while it's picked. */
  hover: ISODate | null;
  /** Today, read on connect; `null` before. */
  today: ISODate | null;
  /** The page's language, read on connect; `null` before. */
  pageLocale: string | null;
  /** The roving focus's own stop key (internal). */
  stop: string | null;
  min: ISODate | null;
  max: ISODate | null;
  unavailable: DateMatchers | null;
  allowUnavailable: boolean;
  months: number;
  weekStartsOn: number;
  weekdayFormat: CalendarWeekdayFormat;
  locale: string | null;
  fixedWeeks: boolean;
  showOutsideDays: boolean;
  readOnly: boolean;
  disabled: boolean;
};

/**
 * A grid's month, its weeks and its labels; the same object until they change.
 * @stable
 */
export type CalendarGridState = {
  month: ISOMonth;
  weeks: CalendarCell[][];
  /** Month and year, like `July 2026`. */
  label: string;
  monthLabel: string;
  yearLabel: string;
  /** The weekday column headers in `weekdayFormat` (`Sun` by default), from `weekStartsOn`. */
  weekdays: string[];
};

/** @stable */
export interface CalendarApi {
  /** The value, read for the mode. */
  readonly value: CalendarValue | null;
  /** The first visible month, resolved. */
  readonly month: ISOMonth | null;
  /** The date with the tab stop. */
  readonly focused: ISODate | null;
  readonly today: ISODate | null;
  /** Clamps each end to min / max, puts the stop on the start and shows it. False when refused. */
  setValue(value: CalendarValue | null, reason?: CalendarValueReason): boolean;
  setMonth(month: ISOMonth, reason?: CalendarMonthReason): boolean;
  /** Shows a date and focuses its day. */
  focusDate(date: ISODate, reason?: CalendarMonthReason): void;
  /** Shows today's month and focuses today's day. */
  goToToday(): void;
  /** Clears the value, shows today's month and focuses today's day. */
  clear(): void;
  /** Call on every open: shows the value's start with the stop on it. */
  onOpen(): void;
  /** The grid at `offset` (0 for the first month), for the state given or the current one. */
  gridState(offset: number, state?: CalendarState): CalendarGridState | null;
  /** A day's flags (what the day trigger's `data-*` say), for a day drawn without a trigger. */
  dayState(date: ISODate, state?: CalendarState): CalendarDayState;
}

/**
 * A day's flags: Zag `getDayTableCellState`.
 * @experimental
 */
export type CalendarDayState = ReturnType<typeof dayState>;

/** The api the slot handlers reach. */
export interface CalendarInternals extends CalendarApi {
  bindRoot(el: HTMLElement): () => void;
  bindTrigger(el: HTMLElement, date: ISODate): () => void;
  refreshToday(): void;
  keydown(event: KeyboardEvent): void;
  press(date: ISODate, event: Event): void;
  hover(date: ISODate, event: PointerEvent): void;
  leave(): void;
  step(direction: 1 | -1, event: Event): void;
  focusIn(date: ISODate): void;
}

type Options = CalendarOptions;
type Settings = Omit<
  CalendarState,
  'value' | 'month' | 'focused' | 'hover' | 'pageLocale' | 'stop'
>;

const present = (flag: unknown) => (flag ? '' : undefined);
const dateOrNull = (value: unknown) => (isISODate(value) ? value : null);

function settingsOf(options: Options, stored: Pick<CalendarState, 'today'>): Settings {
  const months = options.months;
  return {
    mode: options.mode ?? 'single',
    min: dateOrNull(options.min),
    max: dateOrNull(options.max),
    unavailable: options.unavailable ?? null,
    allowUnavailable: options.allowUnavailable ?? true,
    months: months !== undefined && Number.isFinite(months) ? Math.max(1, Math.floor(months)) : 1,
    weekStartsOn: (((options.weekStartsOn ?? 0) % 7) + 7) % 7,
    weekdayFormat: options.weekdayFormat ?? 'short',
    locale: options.locale ?? null,
    fixedWeeks: options.fixedWeeks ?? false,
    showOutsideDays: options.showOutsideDays ?? true,
    readOnly: options.readOnly ?? false,
    disabled: options.disabled ?? false,
    today: options.today !== undefined ? dateOrNull(options.today) : stored.today,
  };
}

/** What every part reads, derived once per state content: see `viewOf`. */
type View = {
  value: CalendarValue | null;
  /** The first visible month, resolved. */
  visible: ISOMonth | null;
  /** The value's dates: a single date or a range's start, and a range's end. */
  start: ISODate | null;
  end: ISODate | null;
  /** A range's start while its end is picked. */
  anchor: ISODate | null;
  /** The preview from the anchor to `hover`, sorted, when the rules allow it. */
  preview: [ISODate, ISODate] | null;
  /** The date with the tab stop. */
  stop: ISODate | null;
};

const rulesOf = (state: CalendarState): RangeRules => ({
  min: state.min,
  max: state.max,
  unavailable: state.unavailable,
  allowUnavailable: state.allowUnavailable,
});
const outOfBounds = (state: CalendarState, date: ISODate) =>
  (state.min !== null && date < state.min) || (state.max !== null && date > state.max);
// Zag `isDateUnavailable`: the matcher, or out of min / max.
const unavailableDate = (state: CalendarState, date: ISODate) =>
  matchesDate(date, state.unavailable) || outOfBounds(state, date);

// Each matcher object or function gets an id, so the view cache can key on it.
const matcherIds = new WeakMap<object, number>();
let lastMatcherId = 0;
function matcherId(matchers: DateMatchers | null) {
  if (matchers === null || (typeof matchers !== 'object' && typeof matchers !== 'function'))
    return String(matchers);
  let id = matcherIds.get(matchers);
  if (id === undefined) {
    id = ++lastMatcherId;
    matcherIds.set(matchers, id);
  }
  return `#${id}`;
}

// The view of a state, by its content: every day part re-reads it, and a controlled value that is a
// new but equal tuple each render (`value={[a, b]}`) hits the same entry.
const views = new Map<string, View>();

function viewOf(state: CalendarState): View {
  const key = [
    state.mode,
    String(state.value),
    state.month,
    state.focused,
    state.hover,
    state.today,
    state.min,
    state.max,
    matcherId(state.unavailable),
    state.allowUnavailable,
    state.months,
  ].join('|');
  let view = views.get(key);
  if (!view) {
    if (views.size > 100) views.clear();
    view = buildView(state);
    views.set(key, view);
  }
  return view;
}

function buildView(state: CalendarState): View {
  const value = normalizeCalendarValue(state.mode, state.value) as CalendarValue | null;
  const dates = value === null ? [] : Array.isArray(value) ? value : [value];
  const start = dates[0] ? dateOf(dates[0]) : null;
  const end = dates[1] ? dateOf(dates[1]) : null;
  const anchor = state.mode === 'range' && start !== null && end === null ? start : null;
  const visible = isISOMonth(state.month)
    ? state.month
    : start !== null
      ? monthOf(start)
      : state.today !== null
        ? // Today's month within `min` and `max`, so there's a date to pick (UI SDK 7a875ae3).
          monthOf(clampDate(state.today, state.min, state.max))
        : null;
  let preview: [ISODate, ISODate] | null = null;
  if (anchor !== null && state.hover !== null) {
    const range = rangeTo(anchor, state.hover, rulesOf(state));
    preview = range ? [range[0], range[1] as ISODate] : null;
  }
  return { value, visible, start, end, anchor, preview, stop: stopOf(state, visible, start) };
}

// The tab stop: the date last moved to while it shows, else the value's start, else today, else
// the first date that can be picked (UI SDK `preferredDate`).
function stopOf(state: CalendarState, visible: ISOMonth | null, start: ISODate | null) {
  if (visible === null) return null;
  const [first, last] = visibleRange(visible, state.months);
  const shows = (date: ISODate | null): date is ISODate =>
    date !== null && date >= first && date <= last;
  // A day past min or max can't take focus, so it never holds the stop (UI SDK 0410825d).
  if (shows(state.focused) && !outOfBounds(state, state.focused)) return state.focused;
  const pickable = (date: ISODate | null): date is ISODate =>
    shows(date) && !unavailableDate(state, date);
  if (pickable(start)) return start;
  if (pickable(state.today)) return state.today;
  const from = clampDate(first, state.min, state.max);
  for (let day = from; day <= last; day = addDays(day, 1)) if (pickable(day)) return day;
  return shows(from) ? from : first;
}

/** The first visible month of a state. */
export const visibleMonth = (state: CalendarState) => viewOf(state).visible;

// A grid's month, weeks and labels, the same object until they change.
const grids = new Map<string, CalendarGridState>();

function gridStateOf(state: CalendarState, offset: number): CalendarGridState | null {
  const first = viewOf(state).visible;
  if (first === null) return null;
  const month = addMonthsTo(first, offset);
  const locale = localeOf(state);
  const key = `${month}|${offset}|${state.months}|${locale}|${state.weekStartsOn}|${state.weekdayFormat}|${state.fixedWeeks}|${state.showOutsideDays}`;
  let grid = grids.get(key);
  if (!grid) {
    if (grids.size > 50) grids.clear();
    const weeks = gridWeeks(month, {
      weekStartsOn: state.weekStartsOn,
      fixedWeeks: state.fixedWeeks,
      offset,
      months: state.months,
    });
    const day = `${month}-01`;
    grid = {
      month,
      weeks: state.showOutsideDays
        ? weeks
        : weeks.map(week => week.map(cell => (cell.outside ? { ...cell, hidden: true } : cell))),
      label: formatDate(day, locale, { month: 'long', year: 'numeric' }),
      monthLabel: monthNames(locale, 'long')[Number(month.slice(5)) - 1] ?? '',
      yearLabel: formatDate(day, locale, { year: 'numeric' }),
      weekdays: weekdayNames(locale, state.weekdayFormat, state.weekStartsOn),
    };
    grids.set(key, grid);
  }
  return grid;
}

/** A day's flags, from the view: Zag `getDayTableCellState` (date-picker.connect.mjs:184-224). */
function dayState(state: CalendarState, date: ISODate) {
  const view = viewOf(state);
  const { start, end, preview } = view;
  const range = state.mode === 'range';
  const inSelected = range && start !== null && end !== null && date >= start && date <= end;
  const inHover = preview !== null && date >= preview[0] && date <= preview[1];
  const bounds = view.visible === null ? null : visibleRange(view.visible, state.months);
  const disabled = state.disabled || outOfBounds(state, date);
  const unavailable = unavailableDate(state, date) && !state.disabled;
  return {
    selected: date === start || date === end,
    inRange: inSelected || inHover,
    inHover,
    hoverStart: preview?.[0] === date,
    hoverEnd: preview?.[1] === date,
    rangeStart: range && date === start,
    rangeEnd: range && date === end,
    disabled,
    unavailable,
    selectable: !disabled && !unavailable,
    invalid: outOfBounds(state, date),
    outside: bounds !== null && (date < bounds[0] || date > bounds[1]),
    today: date === state.today,
    focused: date === view.stop,
  };
}

// Behavior: Zag `translations.dayCell` (date-picker.utils.mjs:40-47) over the long date.
function dayLabel(state: CalendarState, date: ISODate, day: ReturnType<typeof dayState>) {
  const text = formatDate(date, localeOf(state));
  if (day.unavailable) return `Not available. ${text}`;
  if (day.rangeStart) return `Starting range from ${text}`;
  if (day.rangeEnd) return `Range ending at ${text}`;
  if (day.inRange) return `In range. ${text}`;
  if (day.selected) return `Selected date. ${text}`;
  return `Choose ${text}`;
}

const utc = (date: ISODate) => {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const time = new Date(0);
  time.setUTCFullYear(year, month - 1, day);
  return time;
};

// Behavior: Zag `formatSelectedDate` (date-utils/format.mjs:26-35): the long date, a range as
// `start – end` split where `Intl` shares the separator; a range's start alone while it's picked.
function selectedText(view: View, locale: string) {
  const { start, end } = view;
  if (start === null) return '';
  if (end === null || end === start) return formatDate(start, locale);
  const parts = dateFormatter(locale, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).formatRangeToParts(utc(start), utc(end));
  // Zag `formatRange` (format.mjs:4-24): the separator is the last shared literal before the end.
  let at = -1;
  for (const [index, part] of parts.entries()) {
    if (part.source === 'endRange') break;
    if (part.source === 'shared' && part.type === 'literal') at = index;
  }
  const join = (list: typeof parts) => list.map(part => part.value).join('');
  return `${join(parts.slice(0, Math.max(at, 0)))} – ${join(parts.slice(at + 1))}`;
}

// Value reasons that are month reasons too; any other value write turns the month as `list-navigation`.
const MONTH_REASONS: ReadonlySet<string> = new Set(['preset-press', 'input-change', 'imperative']);
const monthReasonOf = (reason: CalendarValueReason): CalendarMonthReason =>
  MONTH_REASONS.has(reason) ? (reason as CalendarMonthReason) : 'list-navigation';

const sameValue = (a: unknown, b: unknown) => String(a) === String(b);

/** Whether Previous (-1) or Next (1) can't turn: past min / max, or the calendar is disabled. */
function stepDisabled(state: CalendarState, direction: 1 | -1) {
  const first = viewOf(state).visible;
  if (state.disabled || first === null) return true;
  return direction < 0
    ? state.min !== null && monthOf(state.min) >= first
    : state.max !== null && monthOf(state.max) <= addMonthsTo(first, state.months - 1);
}

/**
 * A calendar grid; `data-slot`s `calendar-*`.
 * @experimental
 */
export const calendar = definePrimitive({
  name: 'calendar',
  state: (options: Options): CalendarState => {
    const stored = { today: null };
    const month = options.month ?? options.defaultMonth;
    return {
      ...settingsOf(options, stored),
      value: options.value ?? options.defaultValue ?? null,
      month: isISOMonth(month) ? month : null,
      focused: null,
      hover: null,
      pageLocale: null,
      stop: null,
    };
  },
  sync: (options, stored) => settingsOf(options, stored),
  controlled: ['value', 'month'],
  options: {
    mode: 'string',
    min: 'string',
    max: 'string',
    unavailable: 'value',
    allowUnavailable: 'boolean',
    months: 'number',
    pageBy: 'string',
    weekStartsOn: 'number',
    weekdayFormat: 'string',
    locale: 'string',
    timeZone: 'string',
    today: 'string',
    fixedWeeks: 'boolean',
    showOutsideDays: 'boolean',
    readOnly: 'boolean',
    disabled: 'boolean',
    timed: 'boolean',
    picked: 'callback',
    value: 'value',
    month: 'string',
  },
  api: (ctx): CalendarInternals => {
    const { store, options } = ctx;
    const change = createChange(ctx);
    const triggers = new Map<ISODate, HTMLElement>();
    // A day to focus once its trigger mounts (its month is turning into view).
    let focusOnMount: ISODate | null = null;

    /** The state with this commit's options over it. */
    const read = (): CalendarState => {
      const stored = store.get();
      const given = options();
      return {
        ...stored,
        ...settingsOf(given, stored),
        ...(given.value !== undefined && { value: given.value }),
        ...(given.month !== undefined && { month: given.month }),
      };
    };
    const view = () => viewOf(read());
    // Read at the call: a tab left open past midnight acts on the new day.
    const currentToday = () => options().today ?? todayDate(options().timeZone);
    const refreshToday = () => {
      if (options().today !== undefined) return;
      const today = todayDate(options().timeZone);
      if (store.get().today !== today) store.set({ today });
    };

    const roving = createRovingFocus(ctx, {
      key: 'stop',
      // Unavailable days stay focusable; moves stop at min and max (Zag), past which no day takes focus.
      skipDisabled: false,
      move: (event, { from, rtl }) => {
        if (event.ctrlKey || event.metaKey) return undefined;
        const state = read();
        const first = viewOf(state).visible;
        if (first === null) return undefined;
        return moveDate(event, from.key, {
          rtl,
          weekStartsOn: state.weekStartsOn,
          first,
          months: state.months,
          min: state.min,
          max: state.max,
        });
      },
    });

    /** Turns the view; the month as resolved is pinned silently when it doesn't change. */
    const showMonth = (month: ISOMonth, reason: CalendarMonthReason, event?: Event) => {
      if (!isISOMonth(month)) return false;
      if (month === view().visible) {
        if (store.get().month === null) store.set({ month });
        return true;
      }
      return change('month', month, { reason, event });
    };
    // A value write would move a month resolved from the value: pin it first.
    const pin = () => {
      const { visible } = view();
      if (store.get().month === null && visible !== null) store.set({ month: visible });
    };
    // Behavior: DS `useCalendarTime` (components/Calendar/useCalendarTime.ts): its `timeRef`
    // starts at 00:00, follows the value's time, and promotes every date-only single emit.
    let lastTime: TimeParts = { hour: 0, minute: 0 };
    const timedValue = (value: CalendarValue | null): CalendarValue | null => {
      if (!options().timed || typeof value !== 'string') return value;
      const current = view().value;
      if (typeof current === 'string') lastTime = timeParts(current) ?? lastTime;
      if (value.length > 10) {
        lastTime = timeParts(value) ?? lastTime;
        return value;
      }
      return withTime(value, lastTime);
    };
    const writeValue = (
      given: CalendarValue | null,
      reason: CalendarValueReason,
      event?: Event,
    ) => {
      const value = timedValue(given);
      if (sameValue(value, view().value)) return true;
      pin();
      return change('value', value, { reason, event });
    };
    const focusDay = (date: ISODate) => {
      if (store.get().focused !== date) store.set({ focused: date });
      const el = triggers.get(date);
      if (el?.isConnected) {
        focusOnMount = null;
        el.focus();
      } else focusOnMount = date;
    };
    const clampValue = (value: CalendarValue | null): CalendarValue | null => {
      if (value === null) return null;
      const { min, max } = read();
      const clamp = (item: ISODate | ISODateTime) => {
        const date = dateOf(item);
        const to = clampDate(date, min, max);
        if (to === date) return item;
        const time = item.length > 10 ? timeParts(item) : undefined;
        return time ? withTime(to, time) : to;
      };
      return Array.isArray(value)
        ? [clamp(value[0]), value[1] === null ? null : clamp(value[1])]
        : clamp(value);
    };
    const setValue = (
      value: CalendarValue | null,
      reason: CalendarValueReason,
      event?: Event,
    ): boolean => {
      const state = read();
      const normalized = normalizeCalendarValue(state.mode, value) as CalendarValue | null;
      if (value !== null && normalized === null) return false;
      const next = clampValue(normalized);
      // Behavior: Zag `VALUE.SET` + `setFocusedValue` (date-picker.machine.mjs:815-819,1183-1195):
      // the stop on the start, the view kept while it shows the start.
      const first = view().visible;
      if (!writeValue(next, reason, event)) return false;
      const dates = next === null ? [] : Array.isArray(next) ? next : [next];
      if (!dates[0]) return true;
      const start = dateOf(dates[0]);
      store.set({ focused: start, hover: null });
      showMonth(
        first === null ? monthOf(start) : monthToShow(start, first, state.months),
        monthReasonOf(reason),
        event,
      );
      return true;
    };

    const pick = (date: ISODate, event: Event, keyboard: boolean) => {
      const state = read();
      const current = viewOf(state);
      if (state.disabled || state.readOnly || unavailableDate(state, date)) return;
      if (state.mode === 'single') {
        // A value with a time keeps it (`showTime`).
        const time =
          typeof current.value === 'string' && current.value.length > 10
            ? timeParts(current.value)
            : undefined;
        const next = timedValue(time ? withTime(date, time) : date) as CalendarValue;
        if (!writeValue(next, 'item-press', event)) return;
        options().picked?.(next);
        return;
      }
      const previous = current.value as CalendarRangeValue | null;
      const next = pressRange(previous, date, rulesOf(state));
      // A refused end keeps the start (OB-C5 fix: refused uncontrolled too).
      if (next === previous) return;
      if (!writeValue(next, 'item-press', event)) return;
      if (next[1] !== null) {
        store.set({ hover: null });
        options().picked?.(next);
        return;
      }
      if (!keyboard) {
        store.set({ hover: null });
        return;
      }
      // Behavior: Zag `focusNextDay` after a range start from the keyboard
      // (date-picker.machine.mjs:493-521): the stop and focus on the next day, previewed.
      const to = clampDate(addDays(date, 1), state.min, state.max);
      store.set({ hover: to, focused: to });
      const first = view().visible;
      if (first !== null) showMonth(monthToShow(to, first, state.months), 'list-navigation', event);
      focusDay(to);
    };

    ctx.onConnect(() => {
      // Behavior: Zag `announceValueText` (date-picker.machine.mjs:754-774), assertive.
      let last = String(view().value);
      return store.subscribe(() => {
        const current = view();
        const key = String(current.value);
        if (key === last) return;
        last = key;
        announce(selectedText(current, localeOf(read())), { priority: 'assertive' });
      });
    });

    return {
      get value() {
        return view().value;
      },
      get month() {
        return view().visible;
      },
      get focused() {
        return view().stop;
      },
      get today() {
        return read().today;
      },
      setValue: (value, reason = 'imperative') => setValue(value, reason),
      setMonth: (month, reason = 'imperative') => showMonth(month, reason),
      focusDate(date, reason = 'imperative') {
        if (!isISODate(date)) return;
        const state = read();
        const to = clampDate(date, state.min, state.max);
        const first = view().visible;
        showMonth(first === null ? monthOf(to) : monthToShow(to, first, state.months), reason);
        focusDay(to);
      },
      goToToday() {
        // OB-C17 fix: focus goes to today's day once its month shows, not to <body>.
        const today = currentToday();
        refreshToday();
        if (!showMonth(monthOf(today), 'action')) return;
        focusDay(today);
      },
      clear() {
        // OB-C16 fix: focus goes to today's day, not to the trigger behind the open popover.
        if (!writeValue(null, 'clear-press')) return;
        const today = currentToday();
        refreshToday();
        store.set({ hover: null });
        const first = view().visible;
        showMonth(
          first === null ? monthOf(today) : monthToShow(today, first, read().months),
          'action',
        );
        focusDay(today);
      },
      onOpen() {
        // Behavior: Zag `resetView`, `focusFirstSelectedDate` (date-picker.machine.mjs:317-338).
        refreshToday();
        const { start, visible } = view();
        if (start === null) return;
        store.set({ focused: start, hover: null });
        showMonth(
          visible === null ? monthOf(start) : monthToShow(start, visible, read().months),
          'list-navigation',
        );
      },
      gridState: (offset, state) => gridStateOf(state ?? read(), offset),
      dayState: (date, state) => dayState(state ?? read(), date),
      refreshToday,
      bindRoot(el) {
        bindPageLocale(el, pageLocale => store.set({ pageLocale }));
        refreshToday();
        const doc = el.ownerDocument;
        const onVisibility = () => {
          if (doc.visibilityState === 'visible') refreshToday();
        };
        doc.addEventListener('visibilitychange', onVisibility);
        return () => doc.removeEventListener('visibilitychange', onVisibility);
      },
      bindTrigger(el, date) {
        triggers.set(date, el);
        const release = roving.register(date, el, { disabled: false });
        if (focusOnMount === date) {
          focusOnMount = null;
          queueMicrotask(() => {
            if (el.isConnected) el.focus();
          });
        }
        return () => {
          release();
          if (triggers.get(date) === el) triggers.delete(date);
        };
      },
      focusIn(date) {
        if (store.get().focused !== date) store.set({ focused: date });
      },
      keydown(event) {
        if (event.defaultPrevented) return;
        const date = roving.keyOf(event.target);
        if (date === undefined) return;
        // Behavior: Zag `TABLE.ENTER` (date-picker.connect.mjs:416-428); Space too (OB-C2 fix).
        if (
          (event.key === 'Enter' || event.key === ' ') &&
          !event.altKey &&
          !event.ctrlKey &&
          !event.metaKey
        ) {
          event.preventDefault();
          pick(date, event, true);
          return;
        }
        // Escape is not taken: the popover layer closes (R174).
        const to = roving.keydown(event);
        if (to === undefined || to === date) return;
        const state = read();
        const first = viewOf(state).visible;
        store.set({ focused: to, ...(viewOf(state).anchor !== null && { hover: to }) });
        if (first !== null)
          showMonth(monthToShow(to, first, state.months), 'list-navigation', event);
      },
      press(date, event) {
        pick(date, event, false);
      },
      hover(date, event) {
        // Behavior: Zag `CELL.POINTER_MOVE` (date-picker.connect.mjs:582-594): the preview and the
        // stop follow the pointer while a range's end is picked; DOM focus stays (OB-C7 fix).
        if (event.pointerType === 'touch') return;
        const state = read();
        if (viewOf(state).anchor === null || state.hover === date) return;
        if (!dayState(state, date).selectable) return;
        store.set({ hover: date, focused: date });
      },
      leave() {
        if (store.get().hover !== null) store.set({ hover: null });
      },
      step(direction, event) {
        const state = read();
        if (stepDisabled(state, direction)) return;
        const { visible, stop } = viewOf(state);
        if (visible === null) return;
        const reason = direction < 0 ? 'previous-press' : 'next-press';
        if (!showMonth(pageMonth(visible, state.months, direction), reason, event)) return;
        // Behavior: Zag `focusNextPage` (date-picker.machine.mjs:888-911): the stop moves by the page.
        if (stop !== null) {
          store.set({
            focused: clampDate(addMonths(stop, direction * state.months), state.min, state.max),
          });
        }
      },
    };
  },
  agent: {
    actions: {
      setValue: (api, value: CalendarValue | null) => api.setValue(value, 'imperative'),
      setMonth: (api, month: ISOMonth) => api.setMonth(month, 'imperative'),
    },
  },
  slots: {
    root: {
      attrs: state => ({
        'data-disabled': present(state.disabled),
        'data-readonly': present(state.readOnly),
        'data-empty': present(viewOf(state).value === null),
      }),
      bind: (el, ctx) => ctx.api.bindRoot(el),
    },
    // A month's Heading with its Previous and Next (Ark's view control).
    header: {
      attrs: state => ({ 'data-disabled': present(state.disabled) }),
    },
    heading: {},
    previous: {
      typeOnButtonHost: true,
      attrs: state => ({
        type: 'button',
        'aria-label': 'Previous month',
        disabled: stepDisabled(state, -1) || undefined,
        'data-disabled': present(stepDisabled(state, -1)),
      }),
      press: (ctx, event) => ctx.api.step(-1, event as Event),
    },
    next: {
      typeOnButtonHost: true,
      attrs: state => ({
        type: 'button',
        'aria-label': 'Next month',
        disabled: stepDisabled(state, 1) || undefined,
        'data-disabled': present(stepDisabled(state, 1)),
      }),
      press: (ctx, event) => ctx.api.step(1, event as Event),
    },
    // One month: its header and grid. Its `offset` reaches the Grid inside.
    month: {
      props: slotProps<{ offset?: number }>({ offset: true }),
    },
    grid: {
      role: 'grid',
      // The enclosing Month's when left out, else 0.
      props: slotProps<{ offset?: number }>({ offset: { kind: 'number', from: 'month' } }),
      attrs: (state, view) => ({
        'aria-roledescription': 'calendar month',
        'aria-label': gridStateOf(state, view.props.offset ?? 0)?.label,
        'aria-multiselectable': state.mode === 'range' ? 'true' : undefined,
        'aria-readonly': state.readOnly ? 'true' : undefined,
        'aria-disabled': state.disabled ? 'true' : undefined,
        tabIndex: -1,
      }),
      on: {
        keydown: (event, ctx) => ctx.api.keydown(event),
        pointerleave: (_event, ctx) => ctx.api.leave(),
        focusin: (_event, ctx) => ctx.api.refreshToday(),
      },
    },
    weekday: {
      role: 'columnheader',
      props: slotProps<{ index: number }>({ index: 'number' }),
      attrs: (state, view) => ({
        scope: 'col',
        'aria-label': weekdayNames(localeOf(state), 'long', state.weekStartsOn)[view.props.index],
      }),
    },
    // The grid's thead and tbody, around the weekday row and the weeks.
    weekdays: {},
    weeks: {},
    week: { role: 'row' },
    day: {
      role: 'gridcell',
      focus: { none: 'Its day trigger takes focus.' },
      props: slotProps<{ value: ISODate }>({ value: true }),
      attrs: (state, view) => {
        const date = view.props.value;
        const day = dayState(state, date);
        return {
          'aria-selected': String(day.selected || day.inRange),
          'aria-disabled': day.selectable ? undefined : 'true',
          'aria-invalid': day.invalid ? 'true' : undefined,
          'aria-current': day.today ? 'date' : undefined,
          'data-value': date,
        };
      },
    },
    'day-trigger': {
      role: 'button',
      focus: 'roving',
      props: slotProps<{ value: ISODate }>({ value: true }),
      attrs: (state, view) => {
        const date = view.props.value;
        const day = dayState(state, date);
        return {
          // A day past min or max takes no focus at all (UI SDK 0410825d).
          tabIndex: day.invalid ? undefined : !state.disabled && day.focused ? 0 : -1,
          'aria-label': dayLabel(state, date, day),
          'aria-disabled': day.selectable ? undefined : 'true',
          'aria-invalid': day.invalid ? 'true' : undefined,
          'data-disabled': present(!day.selectable),
          'data-selectable': present(day.selectable),
          'data-selected': present(day.selected),
          'data-value': date,
          'data-view': 'day',
          'data-today': present(day.today),
          'data-focus': present(day.focused),
          'data-unavailable': present(day.unavailable),
          'data-range-start': present(day.rangeStart),
          'data-range-end': present(day.rangeEnd),
          'data-in-range': present(day.inRange),
          'data-outside-range': present(day.outside),
          // ponytail: Saturday and Sunday; Zag reads the locale's weekend (`getWeekInfo`).
          'data-weekend': present(weekday(date) === 0 || weekday(date) === 6),
          'data-in-hover-range': present(day.inHover),
          'data-hover-range-start': present(day.hoverStart),
          'data-hover-range-end': present(day.hoverEnd),
        };
      },
      on: {
        // A press on a day past min or max changes nothing, so the focused day keeps focus
        // (UI SDK 0410825d).
        mousedown: (event, ctx) => {
          if (ctx.api.dayState(ctx.props.value).invalid) event.preventDefault();
        },
        click: (event, ctx) => ctx.api.press(ctx.props.value, event),
        pointermove: (event, ctx) => ctx.api.hover(ctx.props.value, event),
        focus: (_event, ctx) => ctx.api.focusIn(ctx.props.value),
      },
      bind: (el, ctx) => ctx.api.bindTrigger(el, ctx.props.value),
    },
    // Footer actions, as a date picker's popover has (Ark's preset trigger, UI SDK's Clear).
    today: {
      typeOnButtonHost: true,
      attrs: state => ({
        type: 'button',
        disabled: state.disabled || undefined,
        'data-disabled': present(state.disabled),
      }),
      press: ctx => ctx.api.goToToday(),
    },
    clear: {
      typeOnButtonHost: true,
      attrs: state => ({
        type: 'button',
        disabled: state.disabled || undefined,
        'data-disabled': present(state.disabled),
      }),
      press: ctx => ctx.api.clear(),
    },
  },
});
