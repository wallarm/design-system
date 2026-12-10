import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { DateFormatProvider } from '../../../components/DateFormatProvider';
import * as DsFormatDateTimeStories from '../../../components/FormatDateTime/FormatDateTime.stories';
import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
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

// The DS stories, rendered as components below the lab version.
const Ds = DsFormatDateTimeStories as unknown as Record<
  Exclude<keyof typeof DsFormatDateTimeStories, 'default'>,
  FC
>;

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

export const Relative: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Relative />
    </div>
  </VStack>
);

export const DateFormat: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12} align='start'>
        <FormatDateTime value='2026-01-01T00:00:00' format='date' />
        <FormatDateTime value='2026-02-11T14:32:07' format='date' />
        <FormatDateTime value='2025-06-15T09:00:00' format='date' />
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.DateFormat />
    </div>
  </VStack>
);

export const DatetimeFormat: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12} align='start'>
        {DATETIMES.map(value => (
          <FormatDateTime key={value} value={value} format='datetime' />
        ))}
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.DatetimeFormat />
    </div>
  </VStack>
);

export const DatetimeLayout: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.DatetimeLayout />
    </div>
  </VStack>
);

export const WithDescription: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithDescription />
    </div>
  </VStack>
);

export const NullValue: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12} align='start'>
        <FormatDateTime value={null} />
        <FormatDateTime value={undefined} />
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.NullValue />
    </div>
  </VStack>
);

export const FutureDate: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <FormatDateTime value={FIVE_MINUTES_AHEAD} format='relative' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.FutureDate />
    </div>
  </VStack>
);

const ORDER_CYCLES = [
  ['Day-first, 24-hour (default)', 'day-first', 24],
  ['Month-first, 12-hour', 'month-first', 12],
  ['Day-first, 12-hour', 'day-first', 12],
  ['Month-first, 24-hour', 'month-first', 24],
] as const;

export const DateOrderAndHourCycle: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.DateOrderAndHourCycle />
    </div>
  </VStack>
);
