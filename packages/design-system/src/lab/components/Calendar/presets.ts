import {
  addDays,
  addMonths,
  type CalendarApi,
  type DateRangePreset,
  dateRangePreset,
  endOfMonth,
  startOfMonth,
} from '@wallarm-org/behaviors';

import type { CalendarMode, CalendarValueChangeReason } from './Calendar';

/** The named ranges (kernel `dateRangePreset`), re-exported as the DS barrel did. */
export type { DateRangePreset } from '@wallarm-org/behaviors';

/** A preset: an ISO date, a `[start, end]` range, a named range, or one computed from today. */
export interface PresetConfig {
  label: string;
  /** One key (`'T'`, `'2'`) that picks it while focus is in the calendar. */
  shortcut?: string;
  value:
    | string
    | [string, string]
    // oxlint-disable-next-line typescript/no-redundant-type-constituents -- string covers it for the checker; it names the ranges for the docs and editor completion
    | DateRangePreset
    | ((today: string) => string | [string, string]);
}

// Every named range, so a string can be told from an ISO value without a cast.
const RANGE_PRESETS = {
  thisWeek: true,
  lastWeek: true,
  thisMonth: true,
  lastMonth: true,
  thisQuarter: true,
  lastQuarter: true,
  thisYear: true,
  lastYear: true,
  last3Days: true,
  last7Days: true,
  last14Days: true,
  last30Days: true,
  last90Days: true,
} satisfies Record<DateRangePreset, true>;
const isRangePreset = (value: string): value is DateRangePreset =>
  Object.hasOwn(RANGE_PRESETS, value);

const daysAgo = (days: number) => (today: string) => addDays(today, -days);

/** DS labels and shortcuts; the dates are read from today at the press (OB-D2 / OB-C8 fix). */
export const DEFAULT_SINGLE_PRESETS: PresetConfig[] = [
  { label: 'Today', value: daysAgo(0), shortcut: 'T' },
  { label: 'Yesterday', value: daysAgo(1), shortcut: 'Y' },
  { label: '1 week ago', value: daysAgo(7), shortcut: 'W' },
  { label: '2 weeks ago', value: daysAgo(14), shortcut: '2' },
  { label: '1st of this month', value: today => startOfMonth(today), shortcut: 'M' },
  { label: '1st of last month', value: today => startOfMonth(addMonths(today, -1)), shortcut: 'L' },
  { label: '1 month ago', value: daysAgo(30), shortcut: '3' },
  { label: '3 months ago', value: daysAgo(90), shortcut: '9' },
];

/**
 * DS labels and values. 'Today' is the last 3 days and 'Last 3 months' the previous quarter, as DS
 * (OB-D3, product copy kept).
 */
export const DEFAULT_RANGE_PRESETS: PresetConfig[] = [
  { label: 'Today', value: 'last3Days', shortcut: 'T' },
  { label: 'Last week', value: 'lastWeek', shortcut: 'W' },
  { label: 'Last 2 weeks', value: 'last14Days', shortcut: '2' },
  { label: 'This month', value: today => [startOfMonth(today), endOfMonth(today)], shortcut: 'M' },
  { label: 'Last month', value: 'lastMonth', shortcut: 'L' },
  { label: 'Last 3 months', value: 'lastQuarter', shortcut: '3' },
  { label: 'Last 90 days', value: 'last90Days', shortcut: '9' },
];

/** Lab-internal: a preset's value on the day given. An ISO value starts with its year's digit. */
export function resolvePreset(
  value: PresetConfig['value'],
  today: string,
): string | [string, string] {
  if (typeof value === 'function') return value(today);
  if (Array.isArray(value) || /^\d/.test(value)) return value;
  // The kernel's own error for a name it doesn't know.
  if (!isRangePreset(value)) throw new RangeError(`Invalid date range preset: ${value}`);
  return dateRangePreset(value, { today });
}

/** Lab-internal: writes a preset through the kernel path; one date in range mode is a start (DS `[d]`). */
export function applyPreset(
  api: CalendarApi,
  mode: CalendarMode,
  value: PresetConfig['value'],
  today: string,
  reason: Extract<CalendarValueChangeReason, 'preset-press' | 'shortcut'>,
) {
  const resolved = resolvePreset(value, today);
  api.setValue(
    mode === 'range' && typeof resolved === 'string' ? [resolved, null] : resolved,
    reason,
  );
}
