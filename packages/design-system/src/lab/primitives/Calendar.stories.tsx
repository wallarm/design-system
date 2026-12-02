import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type {
  CalendarCell,
  CalendarGridState,
  CalendarState,
  CalendarValue,
  ChangeDetails,
} from '@wallarm-org/behaviors';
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

const meta = {
  title: 'Behaviors Lab/Primitives/Calendar',
  component: CalendarRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled `calendar` primitive on the behaviors kernel. Each month is a `table[role=grid]` of `td[role=gridcell]` days; a day of the grid’s own month holds a `div[role=button]` trigger, the one that takes focus (one tab stop across the grids). Arrows move by day and week, Page Up / Page Down by month (Shift: year), Home / End to the first and last visible day; Enter or Space picks. A range starts with `[start, null]`, previews the end under the pointer or the keys, and sorts its ends. Values are ISO strings; a month is `YYYY-MM`. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof CalendarRoot>;

export default meta;

const triggerClass =
  'flex size-32 cursor-pointer items-center justify-center rounded-6 outline-none focus-visible:ring-2 data-disabled:opacity-40 data-in-range:bg-bg-light-primary data-selected:bg-bg-fill-brand data-selected:text-text-primary-alt data-today:font-medium';

const logValue = (value: CalendarValue | null, details: ChangeDetails) => {
  // biome-ignore lint/suspicious/noConsole: the story shows what the primitive emits
  console.info('onValueChange', value, details.reason);
};
const logMonth = (month: string, details: ChangeDetails) => {
  // biome-ignore lint/suspicious/noConsole: the story shows what the primitive emits
  console.info('onMonthChange', month, details.reason);
};

const OFFSETS = [0, 1];

const selectMonths = (state: CalendarState) => state.months;

const renderWeekday = (name: string, index: number) => (
  <CalendarWeekday key={name} index={index} className='size-32 font-normal text-text-secondary'>
    {name}
  </CalendarWeekday>
);

function Month({ offset }: { offset: number }) {
  const grid = useCalendarState((state, api): CalendarGridState | null =>
    api.gridState(offset, state),
  );
  if (!grid) return null;
  const renderCell = (cell: CalendarCell) => {
    if (cell.hidden) return <td key={cell.date} className='size-32' />;
    return (
      <CalendarDay key={cell.date} value={cell.date} offset={offset} className='p-0 text-center'>
        {cell.outside ? (
          <span className='text-text-secondary'>{Number(cell.date.slice(8))}</span>
        ) : (
          <CalendarDayTrigger value={cell.date} offset={offset} className={triggerClass}>
            {Number(cell.date.slice(8))}
          </CalendarDayTrigger>
        )}
      </CalendarDay>
    );
  };
  const renderWeek = (week: CalendarCell[]) => (
    <CalendarWeek key={week[0]?.date}>{week.map(renderCell)}</CalendarWeek>
  );
  return (
    <div className='flex flex-col gap-4'>
      <div className='text-center font-medium'>{grid.label}</div>
      <CalendarGrid offset={offset} className='border-collapse text-sm'>
        <thead aria-hidden='true'>
          <tr>{grid.weekdays.map(renderWeekday)}</tr>
        </thead>
        <tbody>{grid.weeks.map(renderWeek)}</tbody>
      </CalendarGrid>
    </div>
  );
}

const renderMonth = (offset: number) => <Month key={offset} offset={offset} />;

function Months() {
  const count = useCalendarState(selectMonths) ?? 1;
  return <div className='flex gap-16'>{OFFSETS.slice(0, count).map(renderMonth)}</div>;
}

export const Single: StoryFn<typeof meta> = () => (
  <CalendarRoot
    locale='en-US'
    defaultMonth='2026-07'
    onValueChange={logValue}
    onMonthChange={logMonth}
    className='flex flex-col gap-8'
  >
    <div className='flex justify-between'>
      <CalendarPrevious>‹</CalendarPrevious>
      <CalendarHeading className='sr-only'>Calendar</CalendarHeading>
      <CalendarNext>›</CalendarNext>
    </div>
    <Months />
  </CalendarRoot>
);

export const Range: StoryFn<typeof meta> = () => (
  <CalendarRoot
    mode='range'
    months={2}
    locale='en-US'
    defaultMonth='2026-07'
    onValueChange={logValue}
    onMonthChange={logMonth}
    className='flex flex-col gap-8'
  >
    <div className='flex justify-between'>
      <CalendarPrevious>‹</CalendarPrevious>
      <CalendarHeading className='sr-only'>Calendar</CalendarHeading>
      <CalendarNext>›</CalendarNext>
    </div>
    <Months />
  </CalendarRoot>
);
