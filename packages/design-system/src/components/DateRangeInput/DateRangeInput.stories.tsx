import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { CalendarDate, CalendarDateTime } from '../../index';
import { DateFormatProvider } from '../DateFormatProvider';
import { HStack, VStack } from '../Stack';
import { DateRangeInput } from './DateRangeInput';
import type { DateRangeInputProps } from './types';

const DESCRIPTION = [
  'Two dates in one field, for a period the reader knows — pair it with `Calendar` in range mode when they need to see the months to choose.',
  'Same rules as `DateInput`: React Aria date objects, and order and hour cycle from `DateFormatProvider` rather than per input.',
].join(' ');

const meta = {
  title: 'Inputs Date/DateRangeInput',
  component: DateRangeInput,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: DESCRIPTION,
      },
    },
  },
  tags: ['alpha'],
  argTypes: {
    granularity: {
      control: 'select',
      options: ['day', 'hour', 'minute', 'second'],
      description:
        'Determines the smallest unit of time that can be edited. `day` shows date only, `hour`/`minute`/`second` add time segments to both start and end fields.',
    },
    error: {
      control: 'boolean',
      description: 'Whether the input has an error state.',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the input is disabled.',
    },
    readOnly: {
      control: 'boolean',
      description: 'Whether the input is read-only. Displays value but prevents editing.',
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder text shown in both start and end fields when no value is selected.',
    },
    showIcon: {
      control: 'boolean',
      description: 'Whether to show the leading calendar icon. Default: true.',
    },
    showTimeDropdown: {
      control: 'boolean',
      description:
        'Show dropdown for time selection with arrow navigation. Only effective when granularity includes time.',
    },
    timeStep: {
      control: 'number',
      description: 'Time interval in minutes for dropdown options.',
    },
    size: {
      control: 'select',
      options: ['default', 'medium', 'small'],
      description: 'Visual size: default (36px), medium (32px), small (24px).',
    },
  },
  args: {
    granularity: 'day',
    error: false,
    disabled: false,
    readOnly: false,
    showIcon: true,
    size: 'default',
  },
} satisfies Meta<typeof DateRangeInput>;

export default meta;

const defaultValue = {
  start: new CalendarDateTime(2024, 3, 15),
  end: new CalendarDateTime(2024, 3, 22),
};

const sampleRange = {
  start: new CalendarDate(2026, 1, 1),
  end: new CalendarDate(2026, 1, 16),
};

const sampleRangeDateTime = {
  start: new CalendarDateTime(2026, 1, 1, 22, 0),
  end: new CalendarDateTime(2026, 1, 16, 22, 0),
};

const dropdownRoom: StoryFn<typeof meta>['decorators'] = [
  Story => (
    <div style={{ minHeight: 360, paddingBottom: 280 }}>
      <Story />
    </div>
  ),
];

/**
 * Start and end in one control, each segmented. The end cannot precede the start, so the field
 * cannot produce a range the system would reject.
 */
export const Basic: StoryFn<typeof meta> = args => (
  <DateRangeInput {...(args as DateRangeInputProps)} />
);
Basic.decorators = dropdownRoom;
Basic.parameters = { layout: 'padded' };

/**
 * Decoration again, not a trigger — reach for `Calendar` when the icon should open a picker.
 */
export const WithIcon: StoryFn<typeof meta> = () => (
  <HStack gap={24}>
    <VStack gap={12}>
      <span className='sb-annotation'>Without icon</span>
      <DateRangeInput showIcon={false} defaultValue={defaultValue} />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>With icon</span>
      <DateRangeInput defaultValue={defaultValue} />
    </VStack>
  </HStack>
);

/**
 * Default, disabled and error. The error applies to the range as a whole, since a start without
 * an end is not yet an answer.
 */
export const States: StoryFn<typeof meta> = () => (
  <HStack gap={24}>
    <VStack gap={12}>
      <span className='sb-annotation'>Default</span>
      <DateRangeInput />
      <DateRangeInput defaultValue={sampleRange} />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>Disabled</span>
      <DateRangeInput disabled />
      <DateRangeInput disabled defaultValue={sampleRange} />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>Error</span>
      <DateRangeInput error />
      <DateRangeInput error defaultValue={sampleRange} />
    </VStack>
  </HStack>
);

/**
 * The shared height scale. A range is wider than a single date, so check it against the column
 * it lives in.
 */
export const Sizes: StoryFn<typeof meta> = () => (
  <HStack gap={24}>
    <VStack gap={16}>
      <VStack gap={4}>
        <span className='sb-annotation'>Default (36px)</span>
        <DateRangeInput size='default' />
      </VStack>
      <VStack gap={4}>
        <span className='sb-annotation'>Medium (32px)</span>
        <DateRangeInput size='medium' />
      </VStack>
      <VStack gap={4}>
        <span className='sb-annotation'>Small (24px)</span>
        <DateRangeInput size='small' />
      </VStack>
    </VStack>
    <VStack gap={16}>
      <VStack gap={4}>
        <span className='sb-annotation'>Default filled</span>
        <DateRangeInput size='default' defaultValue={sampleRange} />
      </VStack>
      <VStack gap={4}>
        <span className='sb-annotation'>Medium filled</span>
        <DateRangeInput size='medium' defaultValue={sampleRange} />
      </VStack>
      <VStack gap={4}>
        <span className='sb-annotation'>Small filled</span>
        <DateRangeInput size='small' defaultValue={sampleRange} />
      </VStack>
    </VStack>
  </HStack>
);

/**
 * A complete range beside an empty one, which is the clearest way to see how much width the
 * filled state needs.
 */
export const Filled: StoryFn<typeof meta> = () => (
  <VStack gap={16}>
    <VStack gap={4}>
      <span className='sb-annotation'>Date range</span>
      <DateRangeInput defaultValue={sampleRange} data-testid='date-range-input-filled' />
    </VStack>
    <DateFormatProvider order='day-first' hourCycle={24}>
      <VStack gap={4}>
        <span className='sb-annotation'>Date + time range (24h)</span>
        <DateRangeInput granularity='minute' defaultValue={sampleRangeDateTime} />
      </VStack>
    </DateFormatProvider>
    <VStack gap={4}>
      <span className='sb-annotation'>Without icon</span>
      <DateRangeInput showIcon={false} defaultValue={sampleRange} />
    </VStack>
  </VStack>
);

/**
 * Both ends share one granularity. Add time only when the period genuinely turns on it — a
 * report covering part of a day rather than whole days.
 */
export const Granularity: StoryFn<typeof meta> = () => (
  <HStack gap={24}>
    <DateFormatProvider order='day-first' hourCycle={12}>
      <VStack gap={12}>
        <span className='sb-annotation'>12-hour format</span>
        <DateRangeInput placeholder='day' granularity='day' />
        <DateRangeInput placeholder='hour' granularity='hour' />
        <DateRangeInput placeholder='minute' granularity='minute' />
        <DateRangeInput placeholder='second' granularity='second' />
      </VStack>
    </DateFormatProvider>
    <DateFormatProvider order='day-first' hourCycle={24}>
      <VStack gap={12}>
        <span className='sb-annotation'>24-hour format</span>
        <DateRangeInput placeholder='day' granularity='day' />
        <DateRangeInput placeholder='hour' granularity='hour' />
        <DateRangeInput placeholder='minute' granularity='minute' />
        <DateRangeInput placeholder='second' granularity='second' />
      </VStack>
    </DateFormatProvider>
  </HStack>
);

/**
 * Day-first against month-first from the provider, doubly worth seeing here because an
 * ambiguous range is twice as easy to misread.
 */
export const DateOrderComparison: StoryFn<typeof meta> = () => (
  <HStack gap={32}>
    <DateFormatProvider order='day-first'>
      <VStack gap={12}>
        <span className='sb-annotation'>Day first — DD MMM YYYY</span>
        <DateRangeInput />
        <DateRangeInput defaultValue={sampleRange} />
        <DateRangeInput granularity='minute' defaultValue={sampleRangeDateTime} />
      </VStack>
    </DateFormatProvider>
    <DateFormatProvider order='month-first'>
      <VStack gap={12}>
        <span className='sb-annotation'>Month first — MMM DD YYYY</span>
        <DateRangeInput />
        <DateRangeInput defaultValue={sampleRange} />
        <DateRangeInput granularity='minute' defaultValue={sampleRangeDateTime} />
      </VStack>
    </DateFormatProvider>
  </HStack>
);
DateOrderComparison.parameters = { layout: 'padded' };

/**
 * 12-hour against 24-hour from the provider, with no per-input override.
 */
export const HourCycleByContext: StoryFn<typeof meta> = () => (
  <HStack gap={32}>
    <DateFormatProvider order='day-first' hourCycle={12}>
      <VStack gap={12}>
        <span className='sb-annotation'>12-hour (AM/PM)</span>
        <DateRangeInput granularity='minute' defaultValue={sampleRangeDateTime} />
      </VStack>
    </DateFormatProvider>
    <DateFormatProvider order='day-first' hourCycle={24}>
      <VStack gap={12}>
        <span className='sb-annotation'>24-hour</span>
        <DateRangeInput granularity='minute' defaultValue={sampleRangeDateTime} />
      </VStack>
    </DateFormatProvider>
  </HStack>
);
HourCycleByContext.parameters = { layout: 'padded' };

/**
 * Both ends legible, no edit affordances.
 */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <HStack gap={24}>
    <VStack gap={12}>
      <span className='sb-annotation'>Date range</span>
      <DateRangeInput
        readOnly
        defaultValue={sampleRange}
        data-testid='date-range-input-read-only'
      />
    </VStack>
    <VStack gap={12}>
      <span className='sb-annotation'>Date + time range</span>
      <DateRangeInput
        readOnly
        granularity='minute'
        defaultValue={sampleRangeDateTime}
        data-testid='date-range-input-read-only-datetime'
      />
    </VStack>
  </HStack>
);
ReadOnly.parameters = { layout: 'padded' };
