import { type ChangeEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  addDays,
  addMonths,
  type ChangeDetails,
  clampDate,
  createChange,
  createRovingFocus,
  datePattern,
  definePrimitive,
  firstDayOfWeek,
  formatDate,
  type ISODate,
  isISODate,
  isSameMonth,
  monthGrid,
  parseDate,
  slotProps,
  startOfMonth,
  todayDate,
  toLocalDateTime,
  weekdayNames,
} from '@wallarm-org/behaviors';
import { createParts, ToggleGroupItem, ToggleGroupRoot } from '@wallarm-org/behaviors/react';
import { ArrowLeft, ArrowRight } from '../../../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  fieldLabelClasses,
  inputRecipe,
  surfaceClasses,
} from '../../../../recipes';

// The date helpers as the "Date" page writes them: a month you move through with the arrow keys
// (`monthGrid` + `createRovingFocus` with a `move` of its own), a stay counted in days, grids that
// fit their month, today in other zones, and a field read by `parseDate`.

interface DayGridOptions {
  month?: ISODate;
  defaultMonth?: ISODate;
  onMonthChange?: (month: ISODate, details: ChangeDetails<'focus-move'>) => void;
}

interface DayGridState {
  /** The date that holds the tab stop. */
  stop: string | null;
  /** The first day of the month on show. */
  month: ISODate;
}

// Left and Right move a day, Up and Down a week.
const steps: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 };

const dayGrid = definePrimitive({
  name: 'day-grid',
  state: (options: DayGridOptions): DayGridState => ({
    stop: null,
    month: options.month ?? options.defaultMonth ?? startOfMonth(todayDate()),
  }),
  controlled: ['month'],
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, {
        key: 'stop',
        // Tab lands on the first of the month.
        preferred: state => state.month,
        move: (event, { from, rtl }) => {
          if (event.ctrlKey || event.metaKey) return undefined;
          const step = steps[event.key];
          if (step === undefined) return undefined;
          const across = event.key === 'ArrowRight' || event.key === 'ArrowLeft';
          const next = addDays(from.key, rtl && across ? -step : step);
          // Past the month, show the next one. Focus follows once its day mounts.
          if (!isSameMonth(next, ctx.store.get().month)) {
            change('month', startOfMonth(next), { reason: 'focus-move', event });
          }
          return next;
        },
      }),
    };
  },
  slots: {
    root: { role: 'group' },
    day: {
      role: 'button',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
        'data-outside': isSameMonth(String(view.key), state.month) ? undefined : '',
      }),
      on: {
        keydown: (event, ctx) => {
          ctx.api.roving.keydown(event);
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

const DayGrid = createParts(dayGrid, { root: 'div', day: 'button' });

const meta = {
  title: 'Behaviors/Examples/Utilities/Date',
  component: DayGrid.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof DayGrid.Root>;

export default meta;

const locales = ['en-US', 'de-DE', 'ar-EG'];
const directions: Record<string, 'ltr' | 'rtl'> = { 'ar-EG': 'rtl' };

const column = 'flex w-320 flex-col items-start gap-12';
const row = 'flex items-center gap-4';
const toggle = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'data-[state=on]:border-border-brand data-[state=on]:text-text-brand',
);

// The DS Calendar look, as on the Calendar primitive page: the popover surface, the header and the
// 40px cells with a 36px face. The face reads the day's `data-outside` and focus from its button.
const card = cn(surfaceClasses, 'flex flex-col gap-12 pb-8');
const header = 'flex h-36 w-280 items-center justify-between';
const heading = 'ps-8 font-sans text-sm leading-sm text-text-primary';
const arrows = 'flex items-center gap-4 pe-8';
const arrow = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: true }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
const table = 'w-280 border-collapse';
const weekdayCell =
  'h-24 w-40 text-center font-mono text-xs leading-xs font-medium text-text-secondary';
const cell = 'p-0';
const day = 'flex size-40 cursor-pointer items-center justify-center p-2 outline-none';
const face = cn(
  'flex size-36 items-center justify-center rounded-8 font-mono text-sm leading-sm text-text-primary transition-colors',
  '[[data-outside]_&]:text-text-secondary',
  'hover:bg-states-primary-hover',
  '[:focus-visible_&]:ring-3 [:focus-visible_&]:ring-focus-primary',
);
const smallTable = 'border-collapse';
const smallCell = 'size-24 text-center font-mono text-xs leading-xs';

const field = 'flex w-full flex-col gap-4';
const input = inputRecipe({ error: false, size: 'default' });
const readout = 'grid w-full grid-cols-[auto_1fr] gap-x-16 gap-y-4 font-mono text-xs';
const term = 'text-text-secondary';
const value = 'text-text-primary';

/** Tab into the month: focus lands on October 1. Left and Right move a day, Up and Down a week. Move past the month's first or last day: the next month shows and focus stays on the day. Press de-DE: the weeks start on Monday. Press ar-EG: they start on Saturday, right to left, and Left moves to the next day. */
export const MonthGrid: StoryFn<typeof meta> = () => {
  const [locale, setLocale] = useState('en-US');
  const [month, setMonth] = useState<ISODate>('2026-10-01');
  const weekStartsOn = firstDayOfWeek(locale);
  const weeks = monthGrid(month, { weekStartsOn });
  // Narrow names fit a 40px column in every locale; Arabic short names don't.
  const weekdays = weekdayNames(locale, 'narrow', weekStartsOn);

  const handleLocaleChange = (next: string | null) => {
    if (next) setLocale(next);
  };
  const handleMonthChange = (next: ISODate) => setMonth(next);
  const handlePrevious = () => setMonth(addMonths(month, -1));
  const handleNext = () => setMonth(addMonths(month, 1));

  // Narrow names repeat (two Ts in English), so each header is keyed by its first week's date.
  const renderWeekday = (name: string, index: number) => (
    <th key={weeks[0]?.[index]} scope='col' className={weekdayCell}>
      {name}
    </th>
  );
  const renderDay = (date: ISODate) => (
    <td key={date} className={cell}>
      <DayGrid.Day value={date} aria-label={formatDate(date, locale)} className={day}>
        <span className={face}>{formatDate(date, locale, { day: 'numeric' })}</span>
      </DayGrid.Day>
    </td>
  );
  const renderWeek = (week: ISODate[]) => <tr key={week[0]}>{week.map(renderDay)}</tr>;
  const label = formatDate(month, locale, { month: 'long', year: 'numeric' });

  return (
    <div data-testid='date-month-grid' className={column}>
      <ToggleGroupRoot
        aria-label='Locale'
        value={locale}
        deselectable={false}
        onValueChange={handleLocaleChange}
        className={row}
      >
        {locales.map(item => (
          <ToggleGroupItem key={item} value={item} className={toggle}>
            {item}
          </ToggleGroupItem>
        ))}
      </ToggleGroupRoot>
      <DayGrid.Root
        aria-label={label}
        month={month}
        onMonthChange={handleMonthChange}
        className={card}
      >
        <div className={header}>
          <h3 className={heading}>{label}</h3>
          <div className={arrows}>
            <button
              type='button'
              aria-label='Previous month'
              className={arrow}
              onClick={handlePrevious}
            >
              <ArrowLeft />
            </button>
            <button type='button' aria-label='Next month' className={arrow} onClick={handleNext}>
              <ArrowRight />
            </button>
          </div>
        </div>
        <table dir={directions[locale] ?? 'ltr'} lang={locale} className={table}>
          <thead>
            <tr>{weekdays.map(renderWeekday)}</tr>
          </thead>
          <tbody>{weeks.map(renderWeek)}</tbody>
        </table>
      </DayGrid.Root>
    </div>
  );
};

// The booking season a check-in is kept in.
const SEASON_START = '2026-11-01';
const SEASON_END = '2027-01-31';

/** Change the number of nights: the check-out moves by whole days. Pick a check-in before November 1: it moves into the season. Pick one after January 31: it moves back to January 31. */
export const StayDates: StoryFn<typeof meta> = () => {
  const [picked, setPicked] = useState('2026-12-24');
  const [nights, setNights] = useState(3);
  const checkIn = isISODate(picked) ? clampDate(picked, SEASON_START, SEASON_END) : undefined;
  const checkOut = checkIn ? addDays(checkIn, nights) : undefined;

  const handlePickedChange = (event: ChangeEvent<HTMLInputElement>) =>
    setPicked(event.target.value);
  const handleNightsChange = (event: ChangeEvent<HTMLInputElement>) =>
    setNights(Math.max(0, Math.trunc(event.target.valueAsNumber) || 0));

  return (
    <div data-testid='date-stay' className={column}>
      <label className={field}>
        <span className={fieldLabelClasses}>Check-in</span>
        <input type='date' className={input} value={picked} onChange={handlePickedChange} />
      </label>
      <label className={field}>
        <span className={fieldLabelClasses}>Nights</span>
        <input
          type='number'
          min={0}
          className={input}
          value={nights}
          onChange={handleNightsChange}
        />
      </label>
      <dl className={readout}>
        <dt className={term}>clampDate</dt>
        <dd className={value} data-testid='date-stay-check-in'>
          {checkIn ?? '—'}
        </dd>
        <dt className={term}>addDays</dt>
        <dd className={value} data-testid='date-stay-check-out'>
          {checkOut ?? '—'}
        </dd>
        <dt className={term}>formatDate</dt>
        <dd className={value}>{checkOut ? formatDate(checkOut, 'en-US') : '—'}</dd>
      </dl>
    </div>
  );
};

const sizedMonths: ISODate[] = ['2026-02-01', '2026-03-01', '2026-08-01'];

/** Every month has six rows. Press "As needed": February 2026 needs four rows, March five and August six, with weeks that start on Sunday. */
export const MonthSizes: StoryFn<typeof meta> = () => {
  const [mode, setMode] = useState('fixed');
  const fixedWeeks = mode === 'fixed';

  const handleModeChange = (next: string | null) => {
    if (next) setMode(next);
  };

  const renderMonth = (first: ISODate) => {
    const weeks = monthGrid(first, { fixedWeeks });
    const renderDay = (date: ISODate) => (
      <td
        key={date}
        className={cn(
          smallCell,
          isSameMonth(date, first) ? 'text-text-primary' : 'text-text-secondary',
        )}
      >
        {Number(date.slice(8))}
      </td>
    );
    const renderWeek = (week: ISODate[]) => <tr key={week[0]}>{week.map(renderDay)}</tr>;
    return (
      <div key={first} className='flex flex-col gap-4'>
        <span className={cn(fieldLabelClasses, 'ps-4')}>
          {formatDate(first, 'en-US', { month: 'long' })}: {weeks.length} rows
        </span>
        <table className={smallTable}>
          <tbody>{weeks.map(renderWeek)}</tbody>
        </table>
      </div>
    );
  };

  return (
    <div data-testid='date-month-sizes' className='flex flex-col items-start gap-12'>
      <ToggleGroupRoot
        aria-label='Weeks'
        value={mode}
        deselectable={false}
        onValueChange={handleModeChange}
        className={row}
      >
        <ToggleGroupItem value='fixed' className={toggle}>
          Six weeks each
        </ToggleGroupItem>
        <ToggleGroupItem value='fit' className={toggle}>
          As needed
        </ToggleGroupItem>
      </ToggleGroupRoot>
      <div className={cn(surfaceClasses, 'flex items-start gap-16 p-12')}>
        {sizedMonths.map(renderMonth)}
      </div>
    </div>
  );
};

// Kiritimati is UTC+14 and Honolulu UTC−10: 24 hours apart, so they never share a date.
const zones = [
  'Pacific/Kiritimati',
  'Asia/Tokyo',
  'Europe/Berlin',
  'America/New_York',
  'Pacific/Honolulu',
];

/** Each row reads today and the wall clock in its zone. Compare "Here", the browser's own zone. Kiritimati and Honolulu are 24 hours apart, so they never show the same date. */
export const TodayInZones: StoryFn<typeof meta> = () => {
  // Read the clock once, not on every render.
  const [now] = useState(Date.now);

  const renderZone = (zone: string) => (
    <div key={zone} className='contents'>
      <dt className={term}>{zone}</dt>
      <dd className={value}>
        {todayDate(zone)} {toLocalDateTime(now, zone).slice(11, 16)}
      </dd>
    </div>
  );

  return (
    <dl data-testid='date-today' className={cn(readout, 'w-400')}>
      <dt className={term}>Here</dt>
      <dd className={value}>
        {todayDate()} {toLocalDateTime(now).slice(11, 16)}
      </dd>
      {zones.map(renderZone)}
    </dl>
  );
};

const referenceDates: ISODate[] = ['2026-01-01', '2060-01-01'];

/** The field reads 16.10.2026 in de-DE as 2026-10-16. Press en-US: the same text isn't a date there, and the placeholder turns to MM/DD/YYYY. Type 10/16/2026 or October 16 2026: both read as 2026-10-16. Type Feb 30: not a date. In de-DE, type 16.10.70 and switch the reference from 2026 to 2060: the year turns from 1970 to 2070. */
export const ParseDate: StoryFn<typeof meta> = () => {
  const [locale, setLocale] = useState('de-DE');
  const [referenceDate, setReferenceDate] = useState<string>('2026-01-01');
  const [text, setText] = useState('16.10.2026');
  const pattern = datePattern(locale);
  const date = parseDate(text, locale, { referenceDate });

  const handleLocaleChange = (next: string | null) => {
    if (next) setLocale(next);
  };
  const handleReferenceChange = (next: string | null) => {
    if (next) setReferenceDate(next);
  };
  const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => setText(event.target.value);

  return (
    <div data-testid='date-parse' className={column}>
      <ToggleGroupRoot
        aria-label='Locale'
        value={locale}
        deselectable={false}
        onValueChange={handleLocaleChange}
        className={row}
      >
        {locales.slice(0, 2).map(item => (
          <ToggleGroupItem key={item} value={item} className={toggle}>
            {item}
          </ToggleGroupItem>
        ))}
      </ToggleGroupRoot>
      <ToggleGroupRoot
        aria-label='Reference date'
        value={referenceDate}
        deselectable={false}
        onValueChange={handleReferenceChange}
        className={row}
      >
        {referenceDates.map(item => (
          <ToggleGroupItem key={item} value={item} className={toggle}>
            {item.slice(0, 4)}
          </ToggleGroupItem>
        ))}
      </ToggleGroupRoot>
      <label className={field}>
        <span className={fieldLabelClasses}>Date</span>
        <input
          className={input}
          placeholder={pattern.placeholder}
          value={text}
          onChange={handleTextChange}
        />
      </label>
      <dl className={readout}>
        <dt className={term}>parseDate</dt>
        <dd className={value} data-testid='date-parse-value'>
          {date ?? 'undefined'}
        </dd>
        <dt className={term}>formatDate</dt>
        <dd className={value}>{date ? formatDate(date, locale) : '—'}</dd>
        <dt className={term}>fields</dt>
        <dd className={value}>{pattern.fields.join(', ')}</dd>
      </dl>
    </div>
  );
};
