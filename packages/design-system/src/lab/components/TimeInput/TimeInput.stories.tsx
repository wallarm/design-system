import type { FC } from 'react';
import type { Decorator, Meta, StoryFn } from 'storybook-react-rsbuild';
import { DateFormatProvider } from '../../../components/DateFormatProvider';
import { HStack, VStack } from '../../../components/Stack';
import * as DsTimeInputStories from '../../../components/TimeInput/TimeInput.stories';
import { TimeInput } from './index';

const DESCRIPTION = [
  'The lab TimeInput (behaviors `timeInput` primitive on the DateInput body) above, the DS `TimeInput` story (react-aria) below, in the same state.',
  'Same markup and classes as DS: the wrapper `div[data-slot=time-input]` takes the rest props and `data-testid` (wrapper-level analytics), then `InputGroup`, the clock icon, the placeholder overlay, the segment group `div[data-slot=input][role=group]` in the locale time layout, and Clear.',
  'API differences (`time-input-api`): values are ISO times (`22:00`, `14:30:05`), `onValueChange(value, details)` with a cancelable `details`, `invalid` / `required` / `min` / `max` for `error` / `isRequired` / `minValue` / `maxValue`, no `placeholderValue`; `id` and `aria-*` go to the segment group.',
  'Named fixes as DateInput: one change per finished segment, `null` when a value becomes partial, out of range is invalid, `name` submits, Clear focuses the hour, read-only segments stay spinbuttons with `aria-readonly`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/TimeInput',
  component: TimeInput,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    granularity: { control: 'select', options: ['hour', 'minute', 'second'] },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    placeholder: { control: 'text' },
    showIcon: { control: 'boolean' },
    showTimeDropdown: { control: 'boolean' },
    timeStep: { control: 'number' },
    size: { control: 'select', options: ['default', 'medium', 'small'] },
  },
  args: {
    granularity: 'minute',
    invalid: false,
    disabled: false,
    readOnly: false,
    showIcon: true,
    size: 'default',
  },
} satisfies Meta<typeof TimeInput>;

export default meta;

type Story = StoryFn<typeof meta>;

// The DS stories, rendered as components below the lab version.
const Ds = DsTimeInputStories as unknown as Record<
  Exclude<keyof typeof DsTimeInputStories, 'default'>,
  FC
>;

const label = 'text-xs text-text-secondary mb-8';

// DS `dropdownRoom` (an inline-style decorator) as Tailwind classes.
const withDropdownRoom: Decorator = Story => (
  <div className='min-h-[360px] pb-[280px]'>
    <Story />
  </div>
);

const SAMPLE = '22:00';
const SAMPLE_PM = '14:30';

export const Basic: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <TimeInput {...args} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);
Basic.decorators = [withDropdownRoom];
Basic.parameters = { layout: 'padded' };

export const States: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24}>
        <VStack gap={12}>
          <span className='sb-annotation'>Default</span>
          <TimeInput />
          <TimeInput defaultValue={SAMPLE} />
        </VStack>
        <VStack gap={12}>
          <span className='sb-annotation'>Disabled</span>
          <TimeInput disabled />
          <TimeInput disabled defaultValue={SAMPLE_PM} />
        </VStack>
        <VStack gap={12}>
          <span className='sb-annotation'>Error</span>
          <TimeInput invalid />
          <TimeInput invalid defaultValue={SAMPLE_PM} />
        </VStack>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.States />
    </div>
  </VStack>
);

export const Icon: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24}>
        <VStack gap={12}>
          <span className='sb-annotation'>With icon</span>
          <TimeInput showIcon />
          <TimeInput showIcon defaultValue={SAMPLE} />
        </VStack>
        <VStack gap={12}>
          <span className='sb-annotation'>Without icon</span>
          <TimeInput showIcon={false} />
          <TimeInput showIcon={false} defaultValue={SAMPLE} />
        </VStack>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Icon />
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
            <TimeInput size='default' />
          </VStack>
          <VStack gap={4}>
            <span className='sb-annotation'>Medium (32px)</span>
            <TimeInput size='medium' />
          </VStack>
          <VStack gap={4}>
            <span className='sb-annotation'>Small (24px)</span>
            <TimeInput size='small' />
          </VStack>
        </VStack>
        <VStack gap={16}>
          <VStack gap={4}>
            <span className='sb-annotation'>Default filled</span>
            <TimeInput size='default' defaultValue={SAMPLE} />
          </VStack>
          <VStack gap={4}>
            <span className='sb-annotation'>Medium filled</span>
            <TimeInput size='medium' defaultValue={SAMPLE} />
          </VStack>
          <VStack gap={4}>
            <span className='sb-annotation'>Small filled</span>
            <TimeInput size='small' defaultValue={SAMPLE} />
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
        <DateFormatProvider order='day-first' hourCycle={24}>
          <VStack gap={4}>
            <span className='sb-annotation'>24-hour</span>
            <TimeInput defaultValue={SAMPLE} />
          </VStack>
        </DateFormatProvider>
        <DateFormatProvider order='day-first' hourCycle={12}>
          <VStack gap={4}>
            <span className='sb-annotation'>12-hour</span>
            <TimeInput defaultValue={SAMPLE} />
          </VStack>
        </DateFormatProvider>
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
            <TimeInput placeholder='hour' granularity='hour' />
            <TimeInput placeholder='hour:min' granularity='minute' />
            <TimeInput placeholder='hour:min:sec' granularity='second' />
          </VStack>
        </DateFormatProvider>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <VStack gap={12}>
            <span className='sb-annotation'>24-hour format</span>
            <TimeInput placeholder='hour' granularity='hour' />
            <TimeInput placeholder='hour:min' granularity='minute' />
            <TimeInput placeholder='hour:min:sec' granularity='second' />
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

/**
 * `showTimeDropdown` and `timeStep` are accepted; the lab list of times lands with the TimeDropdown
 * task, so the lab half renders without it for now.
 */
export const TimeDropdownSteps: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24}>
        <DateFormatProvider order='day-first' hourCycle={12}>
          <VStack gap={12}>
            <span className='sb-annotation'>12-hour format</span>
            <TimeInput
              placeholder='Every 15 min'
              showTimeDropdown
              timeStep={15}
              data-testid='time-dropdown-15-12h'
            />
            <TimeInput
              placeholder='Every 30 min'
              showTimeDropdown
              timeStep={30}
              data-testid='time-dropdown-30-12h'
            />
            <TimeInput
              placeholder='Every 60 min'
              showTimeDropdown
              timeStep={60}
              data-testid='time-dropdown-60-12h'
            />
          </VStack>
        </DateFormatProvider>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <VStack gap={12}>
            <span className='sb-annotation'>24-hour format</span>
            <TimeInput
              placeholder='Every 15 min'
              showTimeDropdown
              timeStep={15}
              data-testid='time-dropdown-15-24h'
            />
            <TimeInput
              placeholder='Every 30 min'
              showTimeDropdown
              timeStep={30}
              data-testid='time-dropdown-30-24h'
            />
            <TimeInput
              placeholder='Every 60 min'
              showTimeDropdown
              timeStep={60}
              data-testid='time-dropdown-60-24h'
            />
          </VStack>
        </DateFormatProvider>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.TimeDropdownSteps />
    </div>
  </VStack>
);
TimeDropdownSteps.decorators = [withDropdownRoom];
TimeDropdownSteps.parameters = { layout: 'padded' };

export const ReadOnly: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24}>
        <VStack gap={12}>
          <span className='sb-annotation'>Locale</span>
          <TimeInput readOnly defaultValue={SAMPLE} data-testid='time-input-read-only' />
        </VStack>
        <DateFormatProvider order='day-first' hourCycle={12}>
          <VStack gap={12}>
            <span className='sb-annotation'>12-hour</span>
            <TimeInput readOnly defaultValue={SAMPLE} data-testid='time-input-read-only-12h' />
          </VStack>
        </DateFormatProvider>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <VStack gap={12}>
            <span className='sb-annotation'>24-hour</span>
            <TimeInput readOnly defaultValue={SAMPLE} data-testid='time-input-read-only-24h' />
          </VStack>
        </DateFormatProvider>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.ReadOnly />
    </div>
  </VStack>
);
ReadOnly.parameters = { layout: 'padded' };
