import type { FC, Ref } from 'react';
import { cn } from '../../utils/cn';
import { useCalendarContext } from './CalendarContext';
import { CalendarGrid } from './internal/CalendarGrid';

export interface CalendarGridsProps {
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** One month (single) or two (range), with the arrows and jump to today on the last one. */
export const CalendarGrids: FC<CalendarGridsProps> = ({ ref, className }) => {
  const { mode } = useCalendarContext();
  const isRange = mode === 'range';

  return (
    <div
      ref={ref}
      data-slot='calendar-grids'
      className={cn('flex px-12 pb-8 first:pt-12', isRange && 'gap-12', className)}
    >
      <CalendarGrid offset={0} showArrows={!isRange} showJumpToToday={!isRange} />
      {isRange && <CalendarGrid offset={1} showArrows showJumpToToday />}
    </div>
  );
};

CalendarGrids.displayName = 'CalendarGrids';
