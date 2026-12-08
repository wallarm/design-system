import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { CalendarCell, CalendarValue } from '@wallarm-org/behaviors';
import {
  CalendarDay,
  CalendarDayTrigger,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarRoot,
  CalendarWeek,
  CalendarWeekday,
  useCalendarState,
} from '@wallarm-org/behaviors/react';
import { ArrowLeft, ArrowRight } from '../../icons';
import { buttonBaseRecipe, buttonRecipe, cn, surfaceClasses } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Calendar',
  component: CalendarRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof CalendarRoot>;

export default meta;

// The DS Calendar look: the popover surface, then components/Calendar/CalendarHeader and
// CalendarGrid class strings (no recipe has them yet). Each day is the DS 40px cell with a 36px
// face; the face reads the trigger's `data-*` from its parent.
const card = cn(surfaceClasses, 'flex gap-12 pb-8');
const header = 'flex h-36 w-280 items-center justify-between';
const heading = 'flex items-center gap-4 ps-8 font-sans text-sm leading-sm';
const arrows = 'flex items-center gap-4 pe-8';
const arrow = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: true }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
const table = 'w-280 border-collapse focus:outline-none';
const weekdayCell =
  'h-24 w-40 text-center font-mono text-xs leading-xs font-medium text-text-secondary';
const cell = 'relative flex size-40 items-center justify-center p-2';
const trigger = cn(
  cell,
  'cursor-pointer select-none outline-none [[data-readonly]_&]:cursor-default',
  // The today dot, centred under the number; white on a selected day.
  'after:absolute after:inset-x-0 after:bottom-7 after:mx-auto after:size-4 after:rounded-full',
  'data-today:after:bg-bg-fill-brand data-today:data-selected:after:bg-text-primary-alt',
);
const face = cn(
  'flex size-36 items-center justify-center rounded-8 font-mono text-sm leading-sm transition-colors',
  '[[data-selected]_&]:bg-bg-fill-brand [[data-selected]_&]:font-medium [[data-selected]_&]:text-text-primary-alt',
  '[[data-in-range]_&]:bg-states-primary-pressed',
  '[[data-disabled]_&]:cursor-not-allowed [[data-disabled]_&]:text-text-secondary [[data-disabled]_&]:line-through',
  // No hover on a read-only calendar: the DS draws its read-only days static.
  'not-[[data-selected]_&]:not-[[data-disabled]_&]:not-[[data-readonly]_&]:hover:bg-states-primary-hover',
  'not-[[data-selected]_&]:not-[[data-disabled]_&]:not-[[data-readonly]_&]:active:bg-states-primary-pressed',
  '[:focus-visible_&]:ring-3 [:focus-visible_&]:ring-focus-primary',
  '[[data-selected]:focus-visible_&]:ring-focus-brand',
);
const outsideFace =
  'flex size-36 items-center justify-center font-mono text-sm leading-sm text-text-secondary';
const note = 'mb-8 text-sm text-text-secondary';

// A story's "today", so the dot and the first tab stop don't move with the clock.
const TODAY = '2026-07-15';

const renderWeekday = (name: string, index: number) => (
  <CalendarWeekday key={name} index={index} className={weekdayCell}>
    {name}
  </CalendarWeekday>
);

/** One month: its heading, the arrows when `nav` is set, and the grid. */
function Month({ offset, nav }: { offset: number; nav: boolean }) {
  const grid = useCalendarState((state, api) => api.gridState(offset, state));
  if (!grid) return null;

  const renderCell = (day: CalendarCell) => {
    if (day.hidden) return <td key={day.date} className='size-40' />;
    const label = Number(day.date.slice(8));
    return (
      <CalendarDay key={day.date} value={day.date} offset={offset} className='p-0'>
        {day.outside ? (
          <div className={cell}>
            <span className={outsideFace}>{label}</span>
          </div>
        ) : (
          <CalendarDayTrigger value={day.date} offset={offset} className={trigger}>
            <span className={face}>{label}</span>
          </CalendarDayTrigger>
        )}
      </CalendarDay>
    );
  };
  const renderWeek = (week: CalendarCell[]) => (
    <CalendarWeek key={week[0]?.date}>{week.map(renderCell)}</CalendarWeek>
  );

  return (
    <div className='flex flex-col'>
      <div className={header}>
        <CalendarHeading className={heading}>
          <span className='font-medium text-text-primary'>{grid.monthLabel}</span>
          <span className='text-text-secondary'>{grid.yearLabel}</span>
        </CalendarHeading>
        {nav && (
          <div className={arrows}>
            <CalendarPrevious className={arrow}>
              <ArrowLeft size='md' />
            </CalendarPrevious>
            <CalendarNext className={arrow}>
              <ArrowRight size='md' />
            </CalendarNext>
          </div>
        )}
      </div>
      <CalendarGrid offset={offset} className={table}>
        <thead aria-hidden='true'>
          <tr>{grid.weekdays.map(renderWeekday)}</tr>
        </thead>
        <tbody>{grid.weeks.map(renderWeek)}</tbody>
      </CalendarGrid>
    </div>
  );
}

/** Click 20: it fills with the brand color and takes focus. Then try the arrows, Page Down (next month) and Home or End (the month's first or last day). The dot marks today, July 15. */
export const Single: StoryFn<typeof meta> = () => (
  <CalendarRoot
    data-testid='calendar'
    locale='en-US'
    defaultMonth='2026-07'
    today={TODAY}
    className={card}
  >
    <Month offset={0} nav />
  </CalendarRoot>
);

/** Click 10, then move the pointer over the days: the range previews from 10. Click 5 August to end it. The next click starts a new range. Next turns both months at once. */
export const Range: StoryFn<typeof meta> = () => (
  <CalendarRoot
    data-testid='calendar'
    mode='range'
    months={2}
    locale='en-US'
    defaultMonth='2026-07'
    today={TODAY}
    className={card}
  >
    <Month offset={0} nav={false} />
    <Month offset={1} nav />
  </CalendarRoot>
);

/** The page owns the value and prints it above the calendar. Click 3: `onValueChange` stores `2026-07-03` and the text updates. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<CalendarValue | null>('2026-07-20');

  const handleValueChange = (next: CalendarValue | null) => setValue(next);

  return (
    <div data-testid='calendar-controlled'>
      <p data-testid='calendar-value' className={note}>
        Value: {String(value)}
      </p>
      <CalendarRoot
        data-testid='calendar'
        locale='en-US'
        value={value}
        onValueChange={handleValueChange}
        today={TODAY}
        className={card}
      >
        <Month offset={0} nav />
      </CalendarRoot>
    </div>
  );
};

/** Only July 6 to 24 can be picked. The days around are struck through and do nothing on click, the arrows stop at 6 and 24, and Previous and Next are disabled. */
export const MinMax: StoryFn<typeof meta> = () => (
  <CalendarRoot
    data-testid='calendar'
    locale='en-US'
    min='2026-07-06'
    max='2026-07-24'
    today={TODAY}
    className={card}
  >
    <Month offset={0} nav />
  </CalendarRoot>
);

/** Weekends are unavailable and `allowUnavailable={false}`. Click 8, then 14: the end is refused because the range would span a weekend. Click 10 to end it. */
export const UnavailableDates: StoryFn<typeof meta> = () => (
  <CalendarRoot
    data-testid='calendar'
    mode='range'
    locale='en-US'
    defaultMonth='2026-07'
    unavailable={{ weekday: [0, 6] }}
    allowUnavailable={false}
    today={TODAY}
    className={card}
  >
    <Month offset={0} nav />
  </CalendarRoot>
);

/** `readOnly` shows July 6 to 10 as a range. Tab to July 6 and press the arrows: focus moves, and Down Arrow past the last week turns the month. Enter and clicks pick nothing, and days don't highlight on hover. */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <CalendarRoot
    data-testid='calendar'
    mode='range'
    locale='en-US'
    defaultValue={['2026-07-06', '2026-07-10']}
    readOnly
    today={TODAY}
    className={card}
  >
    <Month offset={0} nav />
  </CalendarRoot>
);
