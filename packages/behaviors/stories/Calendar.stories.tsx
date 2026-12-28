import { useState } from 'react';

import type { CalendarValue, ISOMonth } from '@wallarm-org/behaviors';
import {
  CalendarClear,
  CalendarDay,
  CalendarDayTrigger,
  CalendarGrid,
  CalendarHeader,
  CalendarHeading,
  CalendarMonth,
  CalendarNext,
  CalendarPrevious,
  CalendarRoot,
  CalendarToday,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronLeft, ChevronRight } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Calendar',
  component: CalendarRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof CalendarRoot>;

export default meta;

// A story's "today", so the today mark and the first tab stop don't move with the clock.
const TODAY = '2026-07-15';

/** Click 20: it fills and takes focus. Then try the arrows, Page Down (next month) and Home or End (the month's first or last day). The dot marks today, July 15. */
export const Single: StoryFn<typeof meta> = () => (
  <CalendarRoot data-testid='calendar' locale='en-US' defaultMonth='2026-07' today={TODAY}>
    <CalendarMonth offset={0}>
      <CalendarHeader>
        <CalendarHeading />
        <CalendarPrevious>
          <ChevronLeft />
        </CalendarPrevious>
        <CalendarNext>
          <ChevronRight />
        </CalendarNext>
      </CalendarHeader>
      <CalendarGrid>
        <CalendarWeekdays aria-hidden='true'>
          {index => <CalendarWeekday index={index} />}
        </CalendarWeekdays>
        <CalendarWeeks>
          {cell =>
            cell.outside ? (
              <CalendarDay value={cell.date} />
            ) : (
              <CalendarDay value={cell.date}>
                <CalendarDayTrigger value={cell.date} />
              </CalendarDay>
            )
          }
        </CalendarWeeks>
      </CalendarGrid>
    </CalendarMonth>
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
  >
    <CalendarMonth offset={0}>
      <CalendarHeader>
        <CalendarHeading />
      </CalendarHeader>
      <CalendarGrid>
        <CalendarWeekdays aria-hidden='true'>
          {index => <CalendarWeekday index={index} />}
        </CalendarWeekdays>
        <CalendarWeeks>
          {cell =>
            cell.outside ? (
              <CalendarDay value={cell.date} />
            ) : (
              <CalendarDay value={cell.date}>
                <CalendarDayTrigger value={cell.date} />
              </CalendarDay>
            )
          }
        </CalendarWeeks>
      </CalendarGrid>
    </CalendarMonth>
    <CalendarMonth offset={1}>
      <CalendarHeader>
        <CalendarHeading />
        <CalendarPrevious>
          <ChevronLeft />
        </CalendarPrevious>
        <CalendarNext>
          <ChevronRight />
        </CalendarNext>
      </CalendarHeader>
      <CalendarGrid>
        <CalendarWeekdays aria-hidden='true'>
          {index => <CalendarWeekday index={index} />}
        </CalendarWeekdays>
        <CalendarWeeks>
          {cell =>
            cell.outside ? (
              <CalendarDay value={cell.date} />
            ) : (
              <CalendarDay value={cell.date}>
                <CalendarDayTrigger value={cell.date} />
              </CalendarDay>
            )
          }
        </CalendarWeeks>
      </CalendarGrid>
    </CalendarMonth>
  </CalendarRoot>
);

/** The page owns the value and the month and prints them. Click 3: `onValueChange` stores `2026-07-03`. Click Next: `onMonthChange` stores `2026-08`. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<CalendarValue | null>('2026-07-20');
  const [month, setMonth] = useState<ISOMonth>('2026-07');

  const handleValueChange = (next: CalendarValue | null) => setValue(next);
  const handleMonthChange = (next: ISOMonth) => setMonth(next);

  return (
    <>
      <p data-testid='calendar-value'>
        Value: {String(value)}, month: {month}
      </p>
      <CalendarRoot
        data-testid='calendar'
        locale='en-US'
        value={value}
        onValueChange={handleValueChange}
        month={month}
        onMonthChange={handleMonthChange}
        today={TODAY}
      >
        <CalendarMonth offset={0}>
          <CalendarHeader>
            <CalendarHeading />
            <CalendarPrevious>
              <ChevronLeft />
            </CalendarPrevious>
            <CalendarNext>
              <ChevronRight />
            </CalendarNext>
          </CalendarHeader>
          <CalendarGrid>
            <CalendarWeekdays aria-hidden='true'>
              {index => <CalendarWeekday index={index} />}
            </CalendarWeekdays>
            <CalendarWeeks>
              {cell =>
                cell.outside ? (
                  <CalendarDay value={cell.date} />
                ) : (
                  <CalendarDay value={cell.date}>
                    <CalendarDayTrigger value={cell.date} />
                  </CalendarDay>
                )
              }
            </CalendarWeeks>
          </CalendarGrid>
        </CalendarMonth>
      </CalendarRoot>
    </>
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
  >
    <CalendarMonth offset={0}>
      <CalendarHeader>
        <CalendarHeading />
        <CalendarPrevious>
          <ChevronLeft />
        </CalendarPrevious>
        <CalendarNext>
          <ChevronRight />
        </CalendarNext>
      </CalendarHeader>
      <CalendarGrid>
        <CalendarWeekdays aria-hidden='true'>
          {index => <CalendarWeekday index={index} />}
        </CalendarWeekdays>
        <CalendarWeeks>
          {cell =>
            cell.outside ? (
              <CalendarDay value={cell.date} />
            ) : (
              <CalendarDay value={cell.date}>
                <CalendarDayTrigger value={cell.date} />
              </CalendarDay>
            )
          }
        </CalendarWeeks>
      </CalendarGrid>
    </CalendarMonth>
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
  >
    <CalendarMonth offset={0}>
      <CalendarHeader>
        <CalendarHeading />
        <CalendarPrevious>
          <ChevronLeft />
        </CalendarPrevious>
        <CalendarNext>
          <ChevronRight />
        </CalendarNext>
      </CalendarHeader>
      <CalendarGrid>
        <CalendarWeekdays aria-hidden='true'>
          {index => <CalendarWeekday index={index} />}
        </CalendarWeekdays>
        <CalendarWeeks>
          {cell =>
            cell.outside ? (
              <CalendarDay value={cell.date} />
            ) : (
              <CalendarDay value={cell.date}>
                <CalendarDayTrigger value={cell.date} />
              </CalendarDay>
            )
          }
        </CalendarWeeks>
      </CalendarGrid>
    </CalendarMonth>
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
  >
    <CalendarMonth offset={0}>
      <CalendarHeader>
        <CalendarHeading />
        <CalendarPrevious>
          <ChevronLeft />
        </CalendarPrevious>
        <CalendarNext>
          <ChevronRight />
        </CalendarNext>
      </CalendarHeader>
      <CalendarGrid>
        <CalendarWeekdays aria-hidden='true'>
          {index => <CalendarWeekday index={index} />}
        </CalendarWeekdays>
        <CalendarWeeks>
          {cell =>
            cell.outside ? (
              <CalendarDay value={cell.date} />
            ) : (
              <CalendarDay value={cell.date}>
                <CalendarDayTrigger value={cell.date} />
              </CalendarDay>
            )
          }
        </CalendarWeeks>
      </CalendarGrid>
    </CalendarMonth>
  </CalendarRoot>
);

/** `disabled`: Tab skips every day, Previous and Next are disabled, and nothing picks. The value, July 20, still shows. */
export const Disabled: StoryFn<typeof meta> = () => (
  <CalendarRoot
    data-testid='calendar'
    locale='en-US'
    defaultValue='2026-07-20'
    disabled
    today={TODAY}
  >
    <CalendarMonth offset={0}>
      <CalendarHeader>
        <CalendarHeading />
        <CalendarPrevious>
          <ChevronLeft />
        </CalendarPrevious>
        <CalendarNext>
          <ChevronRight />
        </CalendarNext>
      </CalendarHeader>
      <CalendarGrid>
        <CalendarWeekdays aria-hidden='true'>
          {index => <CalendarWeekday index={index} />}
        </CalendarWeekdays>
        <CalendarWeeks>
          {cell =>
            cell.outside ? (
              <CalendarDay value={cell.date} />
            ) : (
              <CalendarDay value={cell.date}>
                <CalendarDayTrigger value={cell.date} />
              </CalendarDay>
            )
          }
        </CalendarWeeks>
      </CalendarGrid>
    </CalendarMonth>
  </CalendarRoot>
);

/** German labels, weeks from Monday (`weekStartsOn={1}`) and two-letter weekdays. `fixedWeeks` keeps six rows in every month, and `showOutsideDays={false}` leaves the days of the months around empty. */
export const LocaleAndWeeks: StoryFn<typeof meta> = () => (
  <CalendarRoot
    data-testid='calendar'
    lang='de-DE'
    locale='de-DE'
    weekStartsOn={1}
    weekdayFormat='two-letter'
    fixedWeeks
    showOutsideDays={false}
    defaultMonth='2026-02'
    today={TODAY}
  >
    <CalendarMonth offset={0}>
      <CalendarHeader>
        <CalendarHeading />
        <CalendarPrevious>
          <ChevronLeft />
        </CalendarPrevious>
        <CalendarNext>
          <ChevronRight />
        </CalendarNext>
      </CalendarHeader>
      <CalendarGrid>
        <CalendarWeekdays aria-hidden='true'>
          {index => <CalendarWeekday index={index} />}
        </CalendarWeekdays>
        <CalendarWeeks>
          {cell =>
            cell.outside ? (
              <CalendarDay value={cell.date} />
            ) : (
              <CalendarDay value={cell.date}>
                <CalendarDayTrigger value={cell.date} />
              </CalendarDay>
            )
          }
        </CalendarWeeks>
      </CalendarGrid>
    </CalendarMonth>
  </CalendarRoot>
);

/** A footer of `CalendarToday` and `CalendarClear`, as a date picker's popover has. Turn to another month and click Today: July shows and July 15 takes focus. Click Clear: the value empties and focus goes to today. */
export const TodayAndClear: StoryFn<typeof meta> = () => (
  <CalendarRoot data-testid='calendar' locale='en-US' defaultValue='2026-08-04' today={TODAY}>
    <CalendarMonth offset={0}>
      <CalendarHeader>
        <CalendarHeading />
        <CalendarPrevious>
          <ChevronLeft />
        </CalendarPrevious>
        <CalendarNext>
          <ChevronRight />
        </CalendarNext>
      </CalendarHeader>
      <CalendarGrid>
        <CalendarWeekdays aria-hidden='true'>
          {index => <CalendarWeekday index={index} />}
        </CalendarWeekdays>
        <CalendarWeeks>
          {cell =>
            cell.outside ? (
              <CalendarDay value={cell.date} />
            ) : (
              <CalendarDay value={cell.date}>
                <CalendarDayTrigger value={cell.date} />
              </CalendarDay>
            )
          }
        </CalendarWeeks>
      </CalendarGrid>
    </CalendarMonth>
    <div>
      <CalendarToday>Today</CalendarToday>
      <CalendarClear>Clear</CalendarClear>
    </div>
  </CalendarRoot>
);
