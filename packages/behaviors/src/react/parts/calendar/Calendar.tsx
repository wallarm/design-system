import { type ComponentProps, createContext, Fragment, type ReactNode, useContext } from 'react';

import type { CalendarCell } from '../../../primitives/calendar/calendarModel';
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
  weekdays: 'thead',
  weekday: 'th',
  weeks: 'tbody',
  week: 'tr',
  day: 'td',
  'day-trigger': 'div',
  today: 'button',
  clear: 'button',
});
const MonthPart = parts.Month;
const HeadingPart = parts.Heading;
const GridPart = parts.Grid;
const WeekdaysPart = parts.Weekdays;
const WeekdayPart = parts.Weekday;
const WeeksPart = parts.Weeks;
const WeekPart = parts.Week;
const DayPart = parts.Day;
const DayTriggerPart = parts.DayTrigger;

// The offset of the enclosing Month or Grid: the parts inside read their month by it.
const OffsetContext = createContext(0);

/**
 * Unstyled Calendar parts on the behaviors kernel; published from `./react` as `Calendar<Part>`.
 * Render a `CalendarMonth` per month (its `offset` reaches the parts inside) holding a
 * `CalendarHeader` (Heading, Previous, Next) and a `CalendarGrid` of `CalendarWeekdays` and
 * `CalendarWeeks`, whose function children render a `CalendarWeekday` per column and a
 * `CalendarDay` per cell, with a `CalendarDayTrigger` in each day of the grid's own month (outside
 * days are display-only). `CalendarToday` and `CalendarClear` are footer buttons.
 * @stable
 */
export const {
  Root: CalendarRoot,
  Header: CalendarHeader,
  Previous: CalendarPrevious,
  Next: CalendarNext,
  Week: CalendarWeek,
} = parts;
/**
 * Shows today's month and focuses today. Give it text.
 * @experimental
 */
export const CalendarToday = parts.Today;
/**
 * Empties the value; focus goes to today. Give it text.
 * @experimental
 */
export const CalendarClear = parts.Clear;
/**
 * `select(state, api)` of the enclosing Calendar Root (e.g. `api.gridState(0)`, `api.goToToday`).
 * @stable
 */
export const useCalendarState = parts.useRoot;

/**
 * One month, `offset` from the first visible (0 by default): the Heading and Grid inside show it.
 * @stable
 */
export function CalendarMonth(props: ComponentProps<typeof MonthPart>) {
  return (
    <OffsetContext value={props.offset ?? 0}>
      <MonthPart {...props} />
    </OffsetContext>
  );
}

/**
 * The month's label, like `July 2026`, unless it has children.
 * @stable
 */
export function CalendarHeading({ children, ...props }: ComponentProps<typeof HeadingPart>) {
  const offset = useContext(OffsetContext);
  const label = useCalendarState((state, api) => api.gridState(offset, state)?.label);
  return <HeadingPart {...props}>{children ?? label}</HeadingPart>;
}

/**
 * The month's `table`, the enclosing Month's unless given an `offset`.
 * @stable
 */
export function CalendarGrid(props: ComponentProps<typeof GridPart>) {
  const month = useContext(OffsetContext);
  return (
    <OffsetContext value={props.offset ?? month}>
      <GridPart {...props} />
    </OffsetContext>
  );
}

/** @stable */
export type CalendarWeekdaysProps = Omit<ComponentProps<typeof WeekdaysPart>, 'children'> & {
  /** Renders a column's header from its index, from `weekStartsOn`. Default: a bare Weekday. */
  children?: (index: number) => ReactNode;
};

/**
 * The grid's `thead`: a row with a column header each weekday, rendered by its function child.
 * @stable
 */
export function CalendarWeekdays({ children, ...props }: CalendarWeekdaysProps) {
  const offset = useContext(OffsetContext);
  const names = useCalendarState((state, api) => api.gridState(offset, state)?.weekdays) ?? [];
  return (
    <WeekdaysPart {...props}>
      <tr>
        {names.map((_, index) => (
          <Fragment key={index}>
            {children ? children(index) : <CalendarWeekday index={index} />}
          </Fragment>
        ))}
      </tr>
    </WeekdaysPart>
  );
}

/**
 * A weekday's column header; shows its name in `weekdayFormat` unless it has children.
 * @stable
 */
export function CalendarWeekday({ children, ...props }: ComponentProps<typeof WeekdayPart>) {
  const offset = useContext(OffsetContext);
  const name = useCalendarState(
    (state, api) => api.gridState(offset, state)?.weekdays[props.index],
  );
  return <WeekdayPart {...props}>{children ?? name}</WeekdayPart>;
}

/** @stable */
export type CalendarWeeksProps = Omit<ComponentProps<typeof WeeksPart>, 'children'> & {
  /** Renders a cell's day; a cell that shows nothing stays an empty `td`. Default: a bare Day. */
  children?: (cell: CalendarCell) => ReactNode;
};

/**
 * The grid's `tbody`: a `CalendarWeek` row a week, its function child rendering each cell's day.
 * @stable
 */
export function CalendarWeeks({ children, ...props }: CalendarWeeksProps) {
  const offset = useContext(OffsetContext);
  const weeks = useCalendarState((state, api) => api.gridState(offset, state)?.weeks) ?? [];
  return (
    <WeeksPart {...props}>
      {weeks.map(week => (
        <WeekPart key={week[0]?.date}>
          {week.map(cell =>
            cell.hidden ? (
              // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- an empty filler cell outside the month, not a control
              <td key={cell.date} />
            ) : (
              <Fragment key={cell.date}>
                {children ? children(cell) : <CalendarDay value={cell.date} />}
              </Fragment>
            ),
          )}
        </WeekPart>
      ))}
    </WeeksPart>
  );
}

const dayOfMonth = (date: string) => Number(date.slice(8));

/**
 * A day's `gridcell`; shows the day of the month unless it has children (a `CalendarDayTrigger`
 * in the grid's own month).
 * @stable
 */
export function CalendarDay({ children, ...props }: ComponentProps<typeof DayPart>) {
  return <DayPart {...props}>{children ?? dayOfMonth(props.value)}</DayPart>;
}

/**
 * The day's button, the one tab stop of the grid; shows the day of the month unless it has children.
 * @stable
 */
export function CalendarDayTrigger({ children, ...props }: ComponentProps<typeof DayTriggerPart>) {
  return <DayTriggerPart {...props}>{children ?? dayOfMonth(props.value)}</DayTriggerPart>;
}
