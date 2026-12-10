import type { FC } from 'react';
import type { Decorator, Meta, StoryFn } from 'storybook-react-rsbuild';
import { DateFormatProvider } from '../../../components/DateFormatProvider';
import * as DsDateRangeInputStories from '../../../components/DateRangeInput/DateRangeInput.stories';
import { HStack, VStack } from '../../../components/Stack';
import { DateRangeInput, type DateRangeInputValue } from './index';

const DESCRIPTION = [
  'The lab DateRangeInput (behaviors `dateRangeInput` primitive: one focus order across both ends) above, the DS `DateRangeInput` story (react-aria) below, in the same state.',
  'Same markup and classes as DS: the wrapper `div[data-slot=date-range-input]` takes the rest props and `data-testid` (wrapper-level analytics), then `InputGroup`, the icon, the group `div[data-slot=date-range-group][role=group]` with the placeholder overlay, the start and end fields `div[data-slot=input][data-field-type]`, the `→` separator, and Clear.',
  'API differences (`date-range-input-api`): values are `[start, end]` ISO tuples or `null`, `onValueChange(value, details)` with a cancelable `details` naming the end that changed (`details.field`), `invalid` for `error`, `name` / `startName` / `endName` / `form` / `required`; the compound parts are gone.',
  'Named fixes: a reversed range is invalid (red border) and not emitted (OB-R1), one change per finished segment (OB-R2), read-only segments stay spinbuttons with `aria-readonly` (OB-R4), a controlled `null` clears a partial once focus leaves (OB-R5), a mouse pick from a time list keeps focus (OB-R8), no U+2069 literal (OB-R10), Clear focuses the start day (OB-R11).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/DateRangeInput',
  component: DateRangeInput,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    granularity: { control: 'select', options: ['day', 'hour', 'minute', 'second'] },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    placeholder: { control: 'text' },
    showIcon: { control: 'boolean' },
    showTimeDropdown: { control: 'boolean' },
    timeStep: { control: 'number' },
    size: { control: 'select', options: ['default', 'medium', 'small'] },
  },
  // The DS Basic defaults; the probe sets `granularity` / `showTimeDropdown` through the URL args.
  args: {
    granularity: 'day',
    invalid: false,
    disabled: false,
    readOnly: false,
    showIcon: true,
    size: 'default',
  },
} satisfies Meta<typeof DateRangeInput>;

export default meta;

type Story = StoryFn<typeof meta>;

// The DS stories, rendered as components below the lab version.
const Ds = DsDateRangeInputStories as unknown as Record<
  Exclude<keyof typeof DsDateRangeInputStories, 'default'>,
  FC
>;

const label = 'text-xs text-text-secondary mb-8';

// DS `dropdownRoom` (an inline-style decorator) as Tailwind classes.
const withDropdownRoom: Decorator = Story => (
  <div className='min-h-[360px] pb-[280px]'>
    <Story />
  </div>
);

const WITH_ICON_RANGE: DateRangeInputValue = ['2024-03-15', '2024-03-22'];
const SAMPLE_RANGE: DateRangeInputValue = ['2026-01-01', '2026-01-16'];
const SAMPLE_RANGE_DATE_TIME: DateRangeInputValue = ['2026-01-01T22:00', '2026-01-16T22:00'];

export const Basic: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DateRangeInput {...args} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);
Basic.decorators = [withDropdownRoom];
Basic.parameters = { layout: 'padded' };

export const WithIcon: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24}>
        <VStack gap={12}>
          <span className='sb-annotation'>Without icon</span>
          <DateRangeInput showIcon={false} defaultValue={WITH_ICON_RANGE} />
        </VStack>
        <VStack gap={12}>
          <span className='sb-annotation'>With icon</span>
          <DateRangeInput defaultValue={WITH_ICON_RANGE} />
        </VStack>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithIcon />
    </div>
  </VStack>
);

export const States: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24}>
        <VStack gap={12}>
          <span className='sb-annotation'>Default</span>
          <DateRangeInput />
          <DateRangeInput defaultValue={SAMPLE_RANGE} />
        </VStack>
        <VStack gap={12}>
          <span className='sb-annotation'>Disabled</span>
          <DateRangeInput disabled />
          <DateRangeInput disabled defaultValue={SAMPLE_RANGE} />
        </VStack>
        <VStack gap={12}>
          <span className='sb-annotation'>Error</span>
          <DateRangeInput invalid />
          <DateRangeInput invalid defaultValue={SAMPLE_RANGE} />
        </VStack>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.States />
    </div>
  </VStack>
);

export const Sizes: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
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
            <DateRangeInput size='default' defaultValue={SAMPLE_RANGE} />
          </VStack>
          <VStack gap={4}>
            <span className='sb-annotation'>Medium filled</span>
            <DateRangeInput size='medium' defaultValue={SAMPLE_RANGE} />
          </VStack>
          <VStack gap={4}>
            <span className='sb-annotation'>Small filled</span>
            <DateRangeInput size='small' defaultValue={SAMPLE_RANGE} />
          </VStack>
        </VStack>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Sizes />
    </div>
  </VStack>
);

export const Filled: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={16}>
        <VStack gap={4}>
          <span className='sb-annotation'>Date range</span>
          <DateRangeInput defaultValue={SAMPLE_RANGE} data-testid='date-range-input-filled' />
        </VStack>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <VStack gap={4}>
            <span className='sb-annotation'>Date + time range (24h)</span>
            <DateRangeInput granularity='minute' defaultValue={SAMPLE_RANGE_DATE_TIME} />
          </VStack>
        </DateFormatProvider>
        <VStack gap={4}>
          <span className='sb-annotation'>Without icon</span>
          <DateRangeInput showIcon={false} defaultValue={SAMPLE_RANGE} />
        </VStack>
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Filled />
    </div>
  </VStack>
);

export const Granularity: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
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
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Granularity />
    </div>
  </VStack>
);

export const DateOrderComparison: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={32}>
        <DateFormatProvider order='day-first'>
          <VStack gap={12}>
            <span className='sb-annotation'>Day first — DD MMM YYYY</span>
            <DateRangeInput />
            <DateRangeInput defaultValue={SAMPLE_RANGE} />
            <DateRangeInput granularity='minute' defaultValue={SAMPLE_RANGE_DATE_TIME} />
          </VStack>
        </DateFormatProvider>
        <DateFormatProvider order='month-first'>
          <VStack gap={12}>
            <span className='sb-annotation'>Month first — MMM DD YYYY</span>
            <DateRangeInput />
            <DateRangeInput defaultValue={SAMPLE_RANGE} />
            <DateRangeInput granularity='minute' defaultValue={SAMPLE_RANGE_DATE_TIME} />
          </VStack>
        </DateFormatProvider>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.DateOrderComparison />
    </div>
  </VStack>
);
DateOrderComparison.parameters = { layout: 'padded' };

export const HourCycleByContext: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={32}>
        <DateFormatProvider order='day-first' hourCycle={12}>
          <VStack gap={12}>
            <span className='sb-annotation'>12-hour (AM/PM)</span>
            <DateRangeInput granularity='minute' defaultValue={SAMPLE_RANGE_DATE_TIME} />
          </VStack>
        </DateFormatProvider>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <VStack gap={12}>
            <span className='sb-annotation'>24-hour</span>
            <DateRangeInput granularity='minute' defaultValue={SAMPLE_RANGE_DATE_TIME} />
          </VStack>
        </DateFormatProvider>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.HourCycleByContext />
    </div>
  </VStack>
);
HourCycleByContext.parameters = { layout: 'padded' };

export const ReadOnly: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24}>
        <VStack gap={12}>
          <span className='sb-annotation'>Date range</span>
          <DateRangeInput
            readOnly
            defaultValue={SAMPLE_RANGE}
            data-testid='date-range-input-read-only'
          />
        </VStack>
        <VStack gap={12}>
          <span className='sb-annotation'>Date + time range</span>
          <DateRangeInput
            readOnly
            granularity='minute'
            defaultValue={SAMPLE_RANGE_DATE_TIME}
            data-testid='date-range-input-read-only-datetime'
          />
        </VStack>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.ReadOnly />
    </div>
  </VStack>
);
ReadOnly.parameters = { layout: 'padded' };
