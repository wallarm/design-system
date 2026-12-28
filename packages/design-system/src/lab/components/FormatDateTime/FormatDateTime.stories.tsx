import { useState } from 'react';

import { subDays, subHours, subMinutes, subMonths, subSeconds, subYears } from 'date-fns';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { DateFormatProvider } from '../../../components/DateFormatProvider';
import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import * as DS from '../../../index';
import { FormatDateTime } from './index';

const DESCRIPTION = [
  'The lab FormatDateTime (lab Tooltip and the date-fns-free `lab/lib/formatDateTime.ts`) above, the DS `FormatDateTime` story below, in the same state.',
  'Same props, markup and text as DS (`format-date-time-api` is report-only): a date-only `YYYY-MM-DD` reads as local midnight (OB-D4), and 28–30 days inside one month read `1 month ago` (OB-D5).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/FormatDateTime',
  component: FormatDateTime,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    format: { control: 'select', options: ['relative', 'date', 'datetime'] },
    layout: { control: 'radio', options: ['stacked', 'inline'] },
    showSeconds: { control: 'boolean' },
  },
  args: {
    value: null,
    format: 'relative',
    layout: 'stacked',
    showSeconds: true,
  },
} satisfies Meta<typeof FormatDateTime>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';

// Plain `Date` arithmetic (no date-fns), read once at module load as the DS story's `now`.
const NOW = Date.now();
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
// Calendar days, months and years on the local clock (date-fns `subDays` / `subMonths` / `subYears`
// keep the wall time across a DST change; a 24 h step would not).
const daysAgo = (days: number) => {
  const date = new Date(NOW);
  date.setDate(date.getDate() - days);
  return date;
};
const monthsAgo = (months: number) => {
  const date = new Date(NOW);
  date.setMonth(date.getMonth() - months);
  return date;
};
const yearsAgo = (years: number) => {
  const date = new Date(NOW);
  date.setFullYear(date.getFullYear() - years);
  return date;
};
const TEN_SECONDS_AGO = new Date(NOW - 10_000);
const TWELVE_MINUTES_AGO = new Date(NOW - 12 * MINUTE);
const THREE_HOURS_AGO = new Date(NOW - 3 * HOUR);
const THIRTY_HOURS_AGO = new Date(NOW - 30 * HOUR);
const FIVE_DAYS_AGO = daysAgo(5);
const THREE_WEEKS_AGO = daysAgo(21);
const THREE_MONTHS_AGO = monthsAgo(3);
const TWO_HUNDRED_DAYS_AGO = daysAgo(200);
const TWO_YEARS_AGO = yearsAgo(2);
const FIVE_MINUTES_AHEAD = new Date(NOW + 5 * MINUTE);

const RELATIVE_ROWS: [string, Date][] = [
  ['Just now', TEN_SECONDS_AGO],
  ['Minutes ago', TWELVE_MINUTES_AGO],
  ['Hours ago', THREE_HOURS_AGO],
  ['Yesterday', THIRTY_HOURS_AGO],
  ['Days ago', FIVE_DAYS_AGO],
  ['Weeks ago', THREE_WEEKS_AGO],
  ['Months ago', THREE_MONTHS_AGO],
  ['Short date', TWO_HUNDRED_DAYS_AGO],
  ['Full date', TWO_YEARS_AGO],
];

const DATETIMES = ['2026-01-01T11:00:00', '2026-02-11T14:32:07', '2025-12-25T23:59:59'];

const now = new Date();

export const Relative: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12} align='start'>
        {RELATIVE_ROWS.map(([name, value]) => (
          <HStack key={name} gap={16} align='center'>
            <span className='sb-annotation w-128'>{name}</span>
            <FormatDateTime value={value} format='relative' />
          </HStack>
        ))}
      </VStack>
    </div>
    {/* DS: Relative (from components/FormatDateTime/FormatDateTime.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={12} align='start'>
        <DS.HStack gap={16} align='center'>
          <span className='sb-annotation w-128'>Just now</span>
          <DS.FormatDateTime value={subSeconds(now, 10)} format='relative' />
        </DS.HStack>
        <DS.HStack gap={16} align='center'>
          <span className='sb-annotation w-128'>Minutes ago</span>
          <DS.FormatDateTime value={subMinutes(now, 12)} format='relative' />
        </DS.HStack>
        <DS.HStack gap={16} align='center'>
          <span className='sb-annotation w-128'>Hours ago</span>
          <DS.FormatDateTime value={subHours(now, 3)} format='relative' />
        </DS.HStack>
        <DS.HStack gap={16} align='center'>
          <span className='sb-annotation w-128'>Yesterday</span>
          <DS.FormatDateTime value={subHours(now, 30)} format='relative' />
        </DS.HStack>
        <DS.HStack gap={16} align='center'>
          <span className='sb-annotation w-128'>Days ago</span>
          <DS.FormatDateTime value={subDays(now, 5)} format='relative' />
        </DS.HStack>
        <DS.HStack gap={16} align='center'>
          <span className='sb-annotation w-128'>Weeks ago</span>
          <DS.FormatDateTime value={subDays(now, 21)} format='relative' />
        </DS.HStack>
        <DS.HStack gap={16} align='center'>
          <span className='sb-annotation w-128'>Months ago</span>
          <DS.FormatDateTime value={subMonths(now, 3)} format='relative' />
        </DS.HStack>
        <DS.HStack gap={16} align='center'>
          <span className='sb-annotation w-128'>Short date</span>
          <DS.FormatDateTime value={subDays(now, 200)} format='relative' />
        </DS.HStack>
        <DS.HStack gap={16} align='center'>
          <span className='sb-annotation w-128'>Full date</span>
          <DS.FormatDateTime value={subYears(now, 2)} format='relative' />
        </DS.HStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const DateFormat: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12} align='start'>
        <FormatDateTime value='2026-01-01T00:00:00' format='date' />
        <FormatDateTime value='2026-02-11T14:32:07' format='date' />
        <FormatDateTime value='2025-06-15T09:00:00' format='date' />
      </VStack>
    </div>
    {/* DS: DateFormat (from components/FormatDateTime/FormatDateTime.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={12} align='start'>
        <DS.FormatDateTime value='2026-01-01T00:00:00' format='date' />
        <DS.FormatDateTime value='2026-02-11T14:32:07' format='date' />
        <DS.FormatDateTime value='2025-06-15T09:00:00' format='date' />
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const DatetimeFormat: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12} align='start'>
        {DATETIMES.map(value => (
          <FormatDateTime key={value} value={value} format='datetime' />
        ))}
      </VStack>
    </div>
    {/* DS: DatetimeFormat (from components/FormatDateTime/FormatDateTime.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={12} align='start'>
        <DS.FormatDateTime value='2026-01-01T11:00:00' format='datetime' />
        <DS.FormatDateTime value='2026-02-11T14:32:07' format='datetime' />
        <DS.FormatDateTime value='2025-12-25T23:59:59' format='datetime' />
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const DatetimeLayout: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={64} align='start'>
        <VStack gap={12} align='start'>
          <span className='sb-annotation'>Stacked (default)</span>
          {DATETIMES.map(value => (
            <FormatDateTime key={value} value={value} format='datetime' layout='stacked' />
          ))}
        </VStack>
        <VStack gap={12} align='start'>
          <span className='sb-annotation'>Inline</span>
          {DATETIMES.map(value => (
            <FormatDateTime key={value} value={value} format='datetime' layout='inline' />
          ))}
        </VStack>
      </HStack>
    </div>
    {/* DS: DatetimeLayout (from components/FormatDateTime/FormatDateTime.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={64} align='start'>
        <DS.VStack gap={12} align='start'>
          <span className='sb-annotation'>Stacked (default)</span>
          <DS.FormatDateTime value='2026-01-01T11:00:00' format='datetime' layout='stacked' />
          <DS.FormatDateTime value='2026-02-11T14:32:07' format='datetime' layout='stacked' />
          <DS.FormatDateTime value='2025-12-25T23:59:59' format='datetime' layout='stacked' />
        </DS.VStack>
        <DS.VStack gap={12} align='start'>
          <span className='sb-annotation'>Inline</span>
          <DS.FormatDateTime value='2026-01-01T11:00:00' format='datetime' layout='inline' />
          <DS.FormatDateTime value='2026-02-11T14:32:07' format='datetime' layout='inline' />
          <DS.FormatDateTime value='2025-12-25T23:59:59' format='datetime' layout='inline' />
        </DS.VStack>
      </DS.HStack>
    </div>
  </DS.VStack>
);

export const WithDescription: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12} align='start'>
        <VStack gap={2}>
          <FormatDateTime value='2026-01-01T00:00:00' format='date' />
          <Text size='sm' color='secondary'>
            Created by admin
          </Text>
        </VStack>
        <VStack gap={2}>
          <FormatDateTime value='2026-02-11T14:32:07' format='date' />
          <Text size='sm' color='secondary'>
            Last modified
          </Text>
        </VStack>
      </VStack>
    </div>
    {/* DS: WithDescription (from components/FormatDateTime/FormatDateTime.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={12} align='start'>
        <DS.VStack gap={2}>
          <DS.FormatDateTime value='2026-01-01T00:00:00' format='date' />
          <DS.Text size='sm' color='secondary'>
            Created by admin
          </DS.Text>
        </DS.VStack>
        <DS.VStack gap={2}>
          <DS.FormatDateTime value='2026-02-11T14:32:07' format='date' />
          <DS.Text size='sm' color='secondary'>
            Last modified
          </DS.Text>
        </DS.VStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const NullValue: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12} align='start'>
        <FormatDateTime value={null} />
        <FormatDateTime value={undefined} />
      </VStack>
    </div>
    {/* DS: NullValue (from components/FormatDateTime/FormatDateTime.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={12} align='start'>
        <DS.FormatDateTime value={null} />
        <DS.FormatDateTime value={undefined} />
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const FutureDate: Story = () => {
  // DS: FutureDate (from components/FormatDateTime/FormatDateTime.stories.tsx)
  const [value] = useState(() => new Date(Date.now() + 5 * 60 * 1000));

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <FormatDateTime value={FIVE_MINUTES_AHEAD} format='relative' />
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.FormatDateTime value={value} format='relative' />
      </div>
    </DS.VStack>
  );
};

const ORDER_CYCLES = [
  ['Day-first, 24-hour (default)', 'day-first', 24],
  ['Month-first, 12-hour', 'month-first', 12],
  ['Day-first, 12-hour', 'day-first', 12],
  ['Month-first, 24-hour', 'month-first', 24],
] as const;

export const DateOrderAndHourCycle: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={24} align='start'>
        {ORDER_CYCLES.map(([name, order, hourCycle]) => (
          <VStack key={name} gap={12} align='start'>
            <span className='sb-annotation'>{name}</span>
            <DateFormatProvider order={order} hourCycle={hourCycle}>
              <VStack gap={8} align='start'>
                <FormatDateTime value='2026-02-11T14:32:07' format='date' />
                <FormatDateTime value='2026-02-11T14:32:07' format='datetime' />
                <FormatDateTime value={TWO_HUNDRED_DAYS_AGO} format='relative' />
              </VStack>
            </DateFormatProvider>
          </VStack>
        ))}
      </VStack>
    </div>
    {/* DS: DateOrderAndHourCycle (from components/FormatDateTime/FormatDateTime.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={24} align='start'>
        <DS.VStack gap={12} align='start'>
          <span className='sb-annotation'>Day-first, 24-hour (default)</span>
          <DS.DateFormatProvider order='day-first' hourCycle={24}>
            <DS.VStack gap={8} align='start'>
              <DS.FormatDateTime value='2026-02-11T14:32:07' format='date' />
              <DS.FormatDateTime value='2026-02-11T14:32:07' format='datetime' />
              <DS.FormatDateTime value={subDays(now, 200)} format='relative' />
            </DS.VStack>
          </DS.DateFormatProvider>
        </DS.VStack>
        <DS.VStack gap={12} align='start'>
          <span className='sb-annotation'>Month-first, 12-hour</span>
          <DS.DateFormatProvider order='month-first' hourCycle={12}>
            <DS.VStack gap={8} align='start'>
              <DS.FormatDateTime value='2026-02-11T14:32:07' format='date' />
              <DS.FormatDateTime value='2026-02-11T14:32:07' format='datetime' />
              <DS.FormatDateTime value={subDays(now, 200)} format='relative' />
            </DS.VStack>
          </DS.DateFormatProvider>
        </DS.VStack>
        <DS.VStack gap={12} align='start'>
          <span className='sb-annotation'>Day-first, 12-hour</span>
          <DS.DateFormatProvider order='day-first' hourCycle={12}>
            <DS.VStack gap={8} align='start'>
              <DS.FormatDateTime value='2026-02-11T14:32:07' format='date' />
              <DS.FormatDateTime value='2026-02-11T14:32:07' format='datetime' />
              <DS.FormatDateTime value={subDays(now, 200)} format='relative' />
            </DS.VStack>
          </DS.DateFormatProvider>
        </DS.VStack>
        <DS.VStack gap={12} align='start'>
          <span className='sb-annotation'>Month-first, 24-hour</span>
          <DS.DateFormatProvider order='month-first' hourCycle={24}>
            <DS.VStack gap={8} align='start'>
              <DS.FormatDateTime value='2026-02-11T14:32:07' format='date' />
              <DS.FormatDateTime value='2026-02-11T14:32:07' format='datetime' />
              <DS.FormatDateTime value={subDays(now, 200)} format='relative' />
            </DS.VStack>
          </DS.DateFormatProvider>
        </DS.VStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);
