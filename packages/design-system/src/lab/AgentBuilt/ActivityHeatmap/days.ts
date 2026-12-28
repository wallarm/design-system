// Days are ISO strings ('2026-03-02') read as UTC, so no time zone or DST shifts them.
const DAY = 86_400_000;

const time = (day: string) => Date.parse(`${day}T00:00:00Z`);
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const addDays = (day: string, days: number) => toDay(time(day) + days * DAY);

/** 0 for Sunday: the row a day sits in. */
export const weekdayOf = (day: string) => new Date(time(day)).getUTCDay();

export interface HeatmapDay {
  date: string;
  /** False for the days that only fill the first and last weeks. */
  inRange: boolean;
}

export interface HeatmapRow {
  weekday: number;
  days: HeatmapDay[];
}

/** Seven weekday rows, Sunday first, of whole weeks from the week of `from` to the week of `to`. */
export function heatmapRows(from: string, to: string): HeatmapRow[] {
  const start = addDays(from, -weekdayOf(from));
  const end = addDays(to, 6 - weekdayOf(to));
  return [0, 1, 2, 3, 4, 5, 6].map(weekday => {
    const days: HeatmapDay[] = [];
    for (let date = addDays(start, weekday); date <= end; date = addDays(date, 7)) {
      days.push({ date, inRange: date >= from && date <= to });
    }
    return { weekday, days };
  });
}
