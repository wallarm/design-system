import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ScheduleGrid,
  ScheduleGridCell,
  ScheduleGridColumnHeader,
  ScheduleGridRow,
  ScheduleGridRowHeader,
} from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/ScheduleGrid',
  component: ScheduleGrid,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A week of hours people paint on or off, e.g. when a rule blocks or when alerts page someone. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own over `createGridFocus`, `createCellRange` and `createDragSession`: an APG data grid with one tab stop. Space or Enter paints the focused slot or the Shift+arrow range; a click or Space on a day or hour header paints that whole row or column, and the corner header paints every slot. A drag paints the rectangle it covers. While a drag or a Shift+arrow range is open, the slots it would change show a dashed preview; Escape drops it. `onValueChange` fires once, on release. The consumer composes rows, headers and one `ScheduleGridCell` per slot.',
      },
    },
  },
} satisfies Meta<typeof ScheduleGrid>;

export default meta;

const DAYS = [
  { id: 'mon', label: 'Mon', name: 'Monday' },
  { id: 'tue', label: 'Tue', name: 'Tuesday' },
  { id: 'wed', label: 'Wed', name: 'Wednesday' },
  { id: 'thu', label: 'Thu', name: 'Thursday' },
  { id: 'fri', label: 'Fri', name: 'Friday' },
  { id: 'sat', label: 'Sat', name: 'Saturday' },
  { id: 'sun', label: 'Sun', name: 'Sunday' },
];
const HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'));
const slot = (day: string, hour: string) => `${day}-${hour}`;
const range = (days: string[], from: number, to: number) =>
  days.flatMap(day => HOURS.slice(from, to).map(hour => slot(day, hour)));

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri'];
// Nightly release window on api.acme.io: blocking is relaxed 01:00–04:00 on weekdays.
const RELEASE_WINDOW = range(WEEKDAYS, 1, 4);
// On-call: business hours on weekdays, plus a weekend shift.
const ON_CALL = [...range(WEEKDAYS, 9, 18), ...range(['sat'], 10, 14)];

const hoursText = (count: number) => `${count} ${count === 1 ? 'hour' : 'hours'}`;

/** When rule r-1042 runs in monitoring mode instead of blocking: paint the release window. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(RELEASE_WINDOW);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <div className='flex flex-col gap-12'>
      <div className='flex flex-col gap-4'>
        <p className='text-sm font-medium text-text-primary'>
          Rule r-1042 · Block SQLi in /api/v2/login
        </p>
        <p className='text-sm text-text-secondary'>
          Painted hours switch the rule to monitoring mode on api.acme.io, so nightly releases are
          not blocked. Drag to paint a range, click a day or hour to paint all of it.
        </p>
      </div>
      <ScheduleGrid
        aria-label='Monitoring-only hours'
        value={value}
        onValueChange={handleValueChange}
        data-testid='schedule-grid'
      >
        <ScheduleGridRow value='hours'>
          <ScheduleGridColumnHeader value='all' aria-label='Whole week'>
            UTC
          </ScheduleGridColumnHeader>
          {HOURS.map((hour, col) => (
            <ScheduleGridColumnHeader key={hour} value={hour} hour={col} aria-label={`${hour}:00`}>
              {hour}
            </ScheduleGridColumnHeader>
          ))}
        </ScheduleGridRow>
        {DAYS.map((day, row) => (
          <ScheduleGridRow key={day.id} value={day.id}>
            <ScheduleGridRowHeader value={day.id} day={row} aria-label={day.name}>
              {day.label}
            </ScheduleGridRowHeader>
            {HOURS.map((hour, col) => (
              <ScheduleGridCell
                key={hour}
                value={slot(day.id, hour)}
                day={row}
                hour={col}
                aria-label={`${day.name} ${hour}:00`}
              />
            ))}
          </ScheduleGridRow>
        ))}
      </ScheduleGrid>
      <p className='text-sm text-text-secondary' data-testid='schedule-grid--summary'>
        Monitoring only for {hoursText(value.length)} a week; blocking the other{' '}
        {hoursText(DAYS.length * HOURS.length - value.length)}.
      </p>
    </div>
  );
};

/** Uncontrolled: `defaultValue` seeds the on-call rotation for incident alerts. */
export const Uncontrolled: StoryFn<typeof meta> = () => (
  <div className='flex flex-col gap-12'>
    <p className='text-sm text-text-secondary'>
      Page the SOC on-call engineer for critical incidents during these hours.
    </p>
    <ScheduleGrid
      aria-label='On-call hours for critical incidents'
      defaultValue={ON_CALL}
      data-testid='schedule-grid'
    >
      <ScheduleGridRow value='hours'>
        <ScheduleGridColumnHeader value='all' aria-label='Whole week'>
          UTC
        </ScheduleGridColumnHeader>
        {HOURS.map((hour, col) => (
          <ScheduleGridColumnHeader key={hour} value={hour} hour={col} aria-label={`${hour}:00`}>
            {hour}
          </ScheduleGridColumnHeader>
        ))}
      </ScheduleGridRow>
      {DAYS.map((day, row) => (
        <ScheduleGridRow key={day.id} value={day.id}>
          <ScheduleGridRowHeader value={day.id} day={row} aria-label={day.name}>
            {day.label}
          </ScheduleGridRowHeader>
          {HOURS.map((hour, col) => (
            <ScheduleGridCell
              key={hour}
              value={slot(day.id, hour)}
              day={row}
              hour={col}
              aria-label={`${day.name} ${hour}:00`}
            />
          ))}
        </ScheduleGridRow>
      ))}
    </ScheduleGrid>
  </div>
);

/** `disabled`: the schedule shows, nothing paints, e.g. when the policy is managed by the org. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div className='flex flex-col gap-12'>
    <p className='text-sm text-text-secondary'>
      Managed by the organization policy: scanner traffic is allowed only in these hours.
    </p>
    <ScheduleGrid
      aria-label='Allowed scan hours'
      disabled
      defaultValue={range(['sat', 'sun'], 0, 6)}
      data-testid='schedule-grid'
    >
      <ScheduleGridRow value='hours'>
        <ScheduleGridColumnHeader value='all' aria-label='Whole week'>
          UTC
        </ScheduleGridColumnHeader>
        {HOURS.map((hour, col) => (
          <ScheduleGridColumnHeader key={hour} value={hour} hour={col} aria-label={`${hour}:00`}>
            {hour}
          </ScheduleGridColumnHeader>
        ))}
      </ScheduleGridRow>
      {DAYS.map((day, row) => (
        <ScheduleGridRow key={day.id} value={day.id}>
          <ScheduleGridRowHeader value={day.id} day={row} aria-label={day.name}>
            {day.label}
          </ScheduleGridRowHeader>
          {HOURS.map((hour, col) => (
            <ScheduleGridCell
              key={hour}
              value={slot(day.id, hour)}
              day={row}
              hour={col}
              aria-label={`${day.name} ${hour}:00`}
            />
          ))}
        </ScheduleGridRow>
      ))}
    </ScheduleGrid>
  </div>
);
