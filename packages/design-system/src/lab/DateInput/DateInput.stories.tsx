import { type FC, useState } from 'react';
import type { Decorator, Meta, StoryFn } from 'storybook-react-rsbuild';
import { todayDate } from '@wallarm-org/behaviors';
import { DateFormatProvider } from '../../components/DateFormatProvider';
import * as DsDateInputStories from '../../components/DateInput/DateInput.stories';
import { HStack, VStack } from '../../components/Stack';
import { Field, FieldAction, FieldDescription, FieldError, FieldLabel } from '../Field';
import { DateInput } from './index';

const DESCRIPTION = [
  'The lab DateInput (behaviors `dateInput` primitive: UI SDK model, react-aria keys) above, the DS `DateInput` story (react-aria) below, in the same state.',
  'Same markup and classes as DS: the wrapper `div[data-slot=date-input]` takes the rest props and `data-testid` (wrapper-level analytics), then `InputGroup`, the icon, the placeholder overlay and the segment group `div[data-slot=input][role=group]` of contenteditable `span[role=spinbutton]` segments in the DS order (`DateFormatProvider`), and Clear.',
  'API differences (`date-input-api`): values are ISO strings (`2026-01-01`, `2026-01-01T22:00`), `onValueChange(value, details)` with a cancelable `details`, `invalid` / `required` / `min` / `max` for `error` / `isRequired` / `minValue` / `maxValue`, no `placeholderValue`; `id` and `aria-*` go to the segment group, which a lab `Field` labels.',
  'Named fixes: one change per finished segment, `null` when a value becomes partial (OB-DI10, OB-DI11), blur fits 30 Feb to 28 Feb and emits (OB-DI1), out of range is invalid (OB-DI3), `name` submits (OB-DI2), Clear focuses the first segment (OB-DI8), read-only segments stay spinbuttons with `aria-readonly` (OB-DI15), a locale writing AM/PM first keeps it (OB-DI17), paste of an ISO or a locale date.',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/DateInput',
  component: DateInput,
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
  // Basic's lab field: a date-time with the TimeDropdown (focus any segment to open it); the DS
  // half keeps its defaults.
  args: {
    granularity: 'minute',
    showTimeDropdown: true,
    invalid: false,
    disabled: false,
    readOnly: false,
    showIcon: true,
    size: 'default',
  },
} satisfies Meta<typeof DateInput>;

export default meta;

type Story = StoryFn<typeof meta>;

// The DS stories, rendered as components below the lab version.
const Ds = DsDateInputStories as unknown as Record<
  Exclude<keyof typeof DsDateInputStories, 'default'>,
  FC
>;

const label = 'text-xs text-text-secondary mb-8';

// DS `dropdownRoom` (an inline-style decorator) as Tailwind classes.
const withDropdownRoom: Decorator = Story => (
  <div className='min-h-[360px] pb-[280px]'>
    <Story />
  </div>
);

const SAMPLE_DATE = '2026-01-01';
const SAMPLE_DATE_TIME = '2026-01-01T22:00';

export const Basic: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DateInput {...args} />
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
          <DateInput showIcon={false} />
        </VStack>
        <VStack gap={12}>
          <span className='sb-annotation'>With icon</span>
          <DateInput />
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
          <DateInput />
          <DateInput defaultValue={SAMPLE_DATE} />
        </VStack>
        <VStack gap={12}>
          <span className='sb-annotation'>Disabled</span>
          <DateInput disabled />
          <DateInput disabled defaultValue={SAMPLE_DATE} />
        </VStack>
        <VStack gap={12}>
          <span className='sb-annotation'>Error</span>
          <DateInput invalid />
          <DateInput invalid defaultValue={SAMPLE_DATE} />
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
            <DateInput size='default' />
          </VStack>
          <VStack gap={4}>
            <span className='sb-annotation'>Medium (32px)</span>
            <DateInput size='medium' />
          </VStack>
          <VStack gap={4}>
            <span className='sb-annotation'>Small (24px)</span>
            <DateInput size='small' />
          </VStack>
        </VStack>
        <VStack gap={16}>
          <VStack gap={4}>
            <span className='sb-annotation'>Default filled</span>
            <DateInput size='default' defaultValue={SAMPLE_DATE} />
          </VStack>
          <VStack gap={4}>
            <span className='sb-annotation'>Medium filled</span>
            <DateInput size='medium' defaultValue={SAMPLE_DATE} />
          </VStack>
          <VStack gap={4}>
            <span className='sb-annotation'>Small filled</span>
            <DateInput size='small' defaultValue={SAMPLE_DATE} />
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
          <span className='sb-annotation'>Date</span>
          <DateInput defaultValue={SAMPLE_DATE} />
        </VStack>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <VStack gap={4}>
            <span className='sb-annotation'>Date + time (24h)</span>
            <DateInput granularity='minute' defaultValue={SAMPLE_DATE_TIME} />
          </VStack>
        </DateFormatProvider>
        <DateFormatProvider order='day-first' hourCycle={12}>
          <VStack gap={4}>
            <span className='sb-annotation'>Date + time (12h)</span>
            <DateInput granularity='minute' defaultValue={SAMPLE_DATE_TIME} />
          </VStack>
        </DateFormatProvider>
        <VStack gap={4}>
          <span className='sb-annotation'>Without icon</span>
          <DateInput showIcon={false} defaultValue={SAMPLE_DATE} />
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
            <DateInput placeholder='day' granularity='day' />
            <DateInput placeholder='hour' granularity='hour' />
            <DateInput placeholder='minute' granularity='minute' />
            <DateInput placeholder='second' granularity='second' />
          </VStack>
        </DateFormatProvider>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <VStack gap={12}>
            <span className='sb-annotation'>24-hour format</span>
            <DateInput placeholder='day' granularity='day' />
            <DateInput placeholder='hour' granularity='hour' />
            <DateInput placeholder='minute' granularity='minute' />
            <DateInput placeholder='second' granularity='second' />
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

export const WithFieldComponents: Story = () => {
  const [value, setValue] = useState<string | null>(null);
  const [errorValue, setErrorValue] = useState<string | null>(() => todayDate());

  const handleSetNow = () => {
    setValue(todayDate());
  };
  const handleValueChange = (next: string | null) => {
    setValue(next);
  };
  const handleErrorValueChange = (next: string | null) => {
    setErrorValue(next);
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={24}>
          <Field>
            <FieldLabel>
              Label
              <FieldAction onClick={handleSetNow}>Set now</FieldAction>
            </FieldLabel>
            <DateInput
              placeholder='Select a date'
              value={value}
              onValueChange={handleValueChange}
            />
            <FieldDescription>This is an input description.</FieldDescription>
          </Field>

          <Field invalid>
            <FieldLabel>Label</FieldLabel>
            <DateInput value={errorValue} onValueChange={handleErrorValueChange} />
            <FieldError>An error message.</FieldError>
          </Field>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.WithFieldComponents />
      </div>
    </VStack>
  );
};

export const DateOrderComparison: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={32}>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <VStack gap={12}>
            <span className='sb-annotation'>Day first — DD MMM YYYY</span>
            <DateInput />
            <DateInput defaultValue={SAMPLE_DATE} />
            <DateInput granularity='minute' defaultValue={SAMPLE_DATE_TIME} />
          </VStack>
        </DateFormatProvider>
        <DateFormatProvider order='month-first' hourCycle={24}>
          <VStack gap={12}>
            <span className='sb-annotation'>Month first — MMM DD YYYY</span>
            <DateInput />
            <DateInput defaultValue={SAMPLE_DATE} />
            <DateInput granularity='minute' defaultValue={SAMPLE_DATE_TIME} />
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
            <DateInput granularity='minute' defaultValue={SAMPLE_DATE_TIME} />
            <DateInput granularity='second' defaultValue={SAMPLE_DATE_TIME} />
          </VStack>
        </DateFormatProvider>
        <DateFormatProvider order='day-first' hourCycle={24}>
          <VStack gap={12}>
            <span className='sb-annotation'>24-hour</span>
            <DateInput granularity='minute' defaultValue={SAMPLE_DATE_TIME} />
            <DateInput granularity='second' defaultValue={SAMPLE_DATE_TIME} />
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
          <span className='sb-annotation'>Date</span>
          <DateInput readOnly defaultValue={SAMPLE_DATE} data-testid='date-input-read-only' />
        </VStack>
        <VStack gap={12}>
          <span className='sb-annotation'>Date + time</span>
          <DateInput
            readOnly
            granularity='minute'
            defaultValue={SAMPLE_DATE_TIME}
            data-testid='date-input-read-only-datetime'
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
