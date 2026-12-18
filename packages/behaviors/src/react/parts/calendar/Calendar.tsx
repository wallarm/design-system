import { calendar } from '../../../primitives/calendar/calendarPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(calendar, {
  root: 'div',
  month: 'div',
  header: 'div',
  heading: 'div',
  previous: 'button',
  next: 'button',
  grid: 'table',
  weekday: 'th',
  week: 'tr',
  day: 'td',
  'day-trigger': 'div',
});

/**
 * Unstyled Calendar parts on the behaviors kernel; published from `./react` as `Calendar<Part>`.
 * Render a `CalendarMonth` per month (its `offset` reaches the `CalendarGrid` inside) holding a
 * `CalendarHeader` (Heading, Previous, Next) and a `CalendarGrid` from `api.gridState(offset)`, a
 * `CalendarDay` per cell and a `CalendarDayTrigger` in each day of the grid's own month (outside
 * days are display-only).
 * @stable
 */
export const {
  Root: CalendarRoot,
  Month: CalendarMonth,
  Header: CalendarHeader,
  Heading: CalendarHeading,
  Previous: CalendarPrevious,
  Next: CalendarNext,
  Grid: CalendarGrid,
  Weekday: CalendarWeekday,
  Week: CalendarWeek,
  Day: CalendarDay,
  DayTrigger: CalendarDayTrigger,
} = parts;
/**
 * `select(state, api)` of the enclosing Calendar Root (e.g. `api.gridState(0)`, `api.goToToday`).
 * @stable
 */
export const useCalendarState = parts.useRoot;
