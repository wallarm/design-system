// Named date ranges relative to today.
// Behavior: Zag `getDateRangePreset` (recon date-core.md §3.3), re-derived on plain dates.
import { todayDate } from './format';
import {
  addDays,
  addMonths,
  addYears,
  endOfMonth,
  endOfWeek,
  type ISODate,
  isISODate,
  startOfMonth,
  startOfWeek,
} from './plainDate';

/**
 * A named range: this or last week, month, quarter or year, or the last n days up to today.
 * @stable
 */
type DateRangePreset =
  | 'thisWeek'
  | 'lastWeek'
  | 'thisMonth'
  | 'lastMonth'
  | 'thisQuarter'
  | 'lastQuarter'
  | 'thisYear'
  | 'lastYear'
  | 'last3Days'
  | 'last7Days'
  | 'last14Days'
  | 'last30Days'
  | 'last90Days';

const lastDays: Partial<Record<DateRangePreset, number>> = {
  last3Days: 3,
  last7Days: 7,
  last14Days: 14,
  last30Days: 30,
  last90Days: 90,
};

/**
 * The first and last dates of a preset range. `today` defaults to the local `todayDate()`, and
 * weeks start on Sunday (`weekStartsOn: 0`) unless told otherwise. Throws a `RangeError` on a
 * `today` that isn't a real date.
 * @stable
 */
function dateRangePreset(
  preset: DateRangePreset,
  options: { today?: ISODate; weekStartsOn?: number } = {},
): [ISODate, ISODate] {
  const today = options.today ?? todayDate();
  if (!isISODate(today)) throw new RangeError(`Invalid date: ${String(today)}`);
  const weekStartsOn = options.weekStartsOn ?? 0;
  // Months back to the first month of today's quarter.
  const intoQuarter = (Number(today.slice(5, 7)) - 1) % 3;
  const days = lastDays[preset];
  if (days !== undefined) return [addDays(today, 1 - days), today];
  switch (preset) {
    case 'thisWeek':
      return [startOfWeek(today, weekStartsOn), endOfWeek(today, weekStartsOn)];
    case 'lastWeek':
      return [
        addDays(startOfWeek(today, weekStartsOn), -7),
        addDays(endOfWeek(today, weekStartsOn), -7),
      ];
    case 'thisMonth':
      return [startOfMonth(today), today];
    case 'lastMonth': {
      const month = addMonths(today, -1);
      return [startOfMonth(month), endOfMonth(month)];
    }
    case 'thisQuarter':
      return [addMonths(startOfMonth(today), -intoQuarter), today];
    case 'lastQuarter':
      return [
        startOfMonth(addMonths(today, -intoQuarter - 3)),
        endOfMonth(addMonths(today, -intoQuarter - 1)),
      ];
    case 'thisYear':
      return [`${today.slice(0, 4)}-01-01`, today];
    case 'lastYear': {
      const year = addYears(today, -1).slice(0, 4);
      return [`${year}-01-01`, `${year}-12-31`];
    }
    default:
      throw new RangeError(`Invalid date range preset: ${preset}`);
  }
}

export { type DateRangePreset, dateRangePreset };
