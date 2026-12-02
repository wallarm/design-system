import type { FC } from 'react';
import { CalendarNext, CalendarPrevious, useCalendarState } from '@wallarm-org/behaviors/react';
import { Button } from '../../../components/Button/Button';
import { Separator } from '../../../components/Separator/Separator';
import { ArrowLeft } from '../../../icons/ArrowLeft';
import { ArrowRight } from '../../../icons/ArrowRight';
import { CornerUpLeft } from '../../../icons/CornerUpLeft';
import { CornerUpRight } from '../../../icons/CornerUpRight';
import { TestIdProvider, useTestId } from '../../../utils/testId';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../Tooltip';
import { useCalendarContext } from '../CalendarContext';
import { headerClass, headingClass } from './classes';

interface CalendarHeaderProps {
  offset: number;
  showArrows: boolean;
  showJumpToToday: boolean;
}

/** components/Calendar/CalendarHeader: month and year, jump to today, Previous and Next. */
export const CalendarHeader: FC<CalendarHeaderProps> = ({
  offset,
  showArrows,
  showJumpToToday,
}) => {
  const { api, readOnly, today } = useCalendarContext();
  const grid = useCalendarState((state, instance) => instance.gridState(offset, state));
  const first = useCalendarState((state, instance) => instance.gridState(0, state)?.month);
  const last = useCalendarState(
    (state, instance) => instance.gridState(state.months - 1, state)?.month,
  );
  const previousId = useTestId('previous');
  const nextId = useTestId('next');
  const todayId = useTestId('today');

  const arrows = showArrows && !readOnly;
  const todayMonth = today?.slice(0, 7);
  const jump =
    showJumpToToday &&
    !readOnly &&
    todayMonth !== undefined &&
    first !== undefined &&
    last !== undefined &&
    (todayMonth < first || todayMonth > last);
  // Pointing back to today when the view is in the future, forward when it is in the past.
  const JumpIcon =
    todayMonth !== undefined && first !== undefined && first > todayMonth
      ? CornerUpLeft
      : CornerUpRight;
  const jumpToToday = () => api.goToToday();

  return (
    <div data-slot='calendar-view-control' className={headerClass}>
      <div className={headingClass}>
        <span className='font-medium text-text-primary'>{grid?.monthLabel}</span>
        <span className='font-normal text-text-secondary'>{grid?.yearLabel}</span>
      </div>

      {(arrows || jump) && (
        // The tooltips take no test id of their own: no `--trigger` / `--content` beside the
        // calendar's.
        <TestIdProvider value={undefined}>
          <div className='flex items-center gap-4 pr-8'>
            {jump && (
              <>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant='ghost'
                      color='neutral'
                      size='small'
                      aria-label='Jump to today'
                      data-slot='calendar-today'
                      data-testid={todayId}
                      onClick={jumpToToday}
                    >
                      <JumpIcon size='md' />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Jump to today</TooltipContent>
                </Tooltip>
                {arrows && (
                  <div className='h-16 flex items-center'>
                    <Separator orientation='vertical' />
                  </div>
                )}
              </>
            )}
            {arrows && (
              <>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <CalendarPrevious asChild data-testid={previousId}>
                      <Button
                        variant='ghost'
                        color='neutral'
                        size='small'
                        aria-label='Previous month'
                      >
                        <ArrowLeft size='md' />
                      </Button>
                    </CalendarPrevious>
                  </TooltipTrigger>
                  <TooltipContent>Previous month</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <CalendarNext asChild data-testid={nextId}>
                      <Button variant='ghost' color='neutral' size='small' aria-label='Next month'>
                        <ArrowRight size='md' />
                      </Button>
                    </CalendarNext>
                  </TooltipTrigger>
                  <TooltipContent>Next month</TooltipContent>
                </Tooltip>
              </>
            )}
          </div>
        </TestIdProvider>
      )}
    </div>
  );
};

CalendarHeader.displayName = 'CalendarHeader';
