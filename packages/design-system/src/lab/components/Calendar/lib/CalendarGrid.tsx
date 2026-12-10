import type { FC } from 'react';
import type { CalendarCell } from '@wallarm-org/behaviors';
import {
  CalendarDay,
  CalendarDayTrigger,
  CalendarWeek,
  CalendarWeekday,
  CalendarGrid as GridPart,
  useCalendarState,
} from '@wallarm-org/behaviors/react';
import { cn } from '../../../../utils/cn';
import { useTestId } from '../../../../utils/testId';
import { useCalendarContext } from '../CalendarContext';
import { CalendarHeader } from './CalendarHeader';
import {
  cellClass,
  staticDayClass,
  tableClass,
  todayDotClass,
  triggerClass,
  triggerDayClass,
  weekdayClass,
} from './classes';

interface CalendarGridProps {
  /** The month's place among the visible ones (0 for the first). */
  offset: number;
  showArrows: boolean;
  showJumpToToday: boolean;
}

/** components/Calendar/CalendarGrid on the kernel grid parts: header, weekdays, day cells. */
export const CalendarGrid: FC<CalendarGridProps> = ({ offset, showArrows, showJumpToToday }) => {
  const grid = useCalendarState((state, api) => api.gridState(offset, state));
  const gridId = useTestId('grid');
  if (!grid) return null;

  return (
    <div data-slot='calendar-view' className='flex flex-col'>
      <CalendarHeader offset={offset} showArrows={showArrows} showJumpToToday={showJumpToToday} />
      <GridPart offset={offset} data-testid={gridId} className={tableClass}>
        <thead aria-hidden='true'>
          <tr>
            {grid.weekdays.map((name, index) => (
              <CalendarWeekday key={name} index={index} className={weekdayClass}>
                {name}
              </CalendarWeekday>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.weeks.map(week => (
            <CalendarWeek key={week[0]?.date}>
              {week.map(cell => (
                <Day key={cell.date} cell={cell} offset={offset} />
              ))}
            </CalendarWeek>
          ))}
        </tbody>
      </GridPart>
    </div>
  );
};

CalendarGrid.displayName = 'CalendarGrid';

const Day: FC<{ cell: CalendarCell; offset: number }> = ({ cell, offset }) => {
  const { readOnly, today } = useCalendarContext();
  const dayId = useTestId('day');
  // Range mode: a day of the month on the other grid's side shows nothing (DS).
  if (cell.hidden) return <td className='w-40 h-40' />;
  const isToday = cell.date === today;
  const label = Number(cell.date.slice(8));

  if (cell.outside || readOnly) {
    return (
      <CalendarDay value={cell.date} offset={offset}>
        <StaticDay date={cell.date} outside={cell.outside} label={label} today={isToday} />
      </CalendarDay>
    );
  }
  return (
    <CalendarDay value={cell.date} offset={offset}>
      <CalendarDayTrigger
        value={cell.date}
        offset={offset}
        data-testid={dayId}
        className={triggerClass}
      >
        <span className={triggerDayClass}>{label}</span>
        {isToday && (
          <span className={cn(todayDotClass, '[[data-selected]_&]:bg-text-primary-alt')} />
        )}
      </CalendarDayTrigger>
    </CalendarDay>
  );
};

// An outside-month or read-only day: display only, its look from the kernel's day flags.
const StaticDay: FC<{ date: string; outside: boolean; label: number; today: boolean }> = ({
  date,
  outside,
  label,
  today,
}) => {
  // A string, so the selector result compares equal between renders.
  const flags = useCalendarState((state, api) => {
    const day = api.dayState(date, state);
    return `${day.selected}|${day.inRange}`;
  });
  const selected = flags?.startsWith('true|') ?? false;
  const inRange = flags?.endsWith('|true') ?? false;
  return (
    <div className={cellClass}>
      <span className={staticDayClass(outside, { selected, inRange })}>{label}</span>
      {/* DS draws the today dot on read-only days, never on outside ones. */}
      {today && !outside && (
        <span className={cn(todayDotClass, selected && 'bg-text-primary-alt')} />
      )}
    </div>
  );
};
