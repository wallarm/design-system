import { useState } from 'react';
import type { Decorator, Meta, StoryFn } from 'storybook-react-rsbuild';
import { todayDate } from '@wallarm-org/behaviors';
import { DateFormatProvider } from '../../../components/DateFormatProvider';
import * as DSField from '../../../components/Field';
import { HStack, VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { Field, FieldAction, FieldDescription, FieldError, FieldLabel } from '../Field';
import { DateInput } from './index';

const DESCRIPTION = [
  'The lab DateInput (behaviors `dateInput` primitive: UI SDK model, react-aria keys) above, the DS `DateInput` story (react-aria) below, in the same state.',
  'Same markup and classes as DS: the wrapper `div[data-slot=date-input]` takes the rest props and `data-testid` (wrapper-level analytics), then `InputGroup`, the icon, the placeholder overlay and the segment group `div[data-slot=input][role=group]` of contenteditable `span[role=spinbutton]` segments in the DS order (`DateFormatProvider`), and Clear.',
  'API differences (`date-input-api`): values are ISO strings (`2026-01-01`, `2026-01-01T22:00`), `onValueChange(value, details)` with a cancelable `details`, `invalid` / `required` / `min` / `max` for `error` / `isRequired` / `minValue` / `maxValue`, no `placeholderValue`; `id` and `aria-*` go to the segment group, which a lab `Field` labels.',
  'Named fixes: one change per finished segment, `null` when a value becomes partial (OB-DI10, OB-DI11), blur fits 30 Feb to 28 Feb and emits (OB-DI1), out of range is invalid (OB-DI3), `name` submits (OB-DI2), Clear focuses the first segment (OB-DI8), read-only segments stay spinbuttons with `aria-readonly` (OB-DI15), a locale writing AM/PM first keeps it (OB-DI17), paste of an ISO or a locale date.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/DateInput',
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
    granularity: 'day',
    invalid: false,
    disabled: false,
    readOnly: false,
    showIcon: true,
    size: 'default',
  },
} satisfies Meta<typeof DateInput>;

export default meta;

type Story = StoryFn<typeof meta>;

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
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DateInput {...args} />
    </div>
    {/* DS: Basic (from components/DateInput/DateInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div style={{ minHeight: 360, paddingBottom: 280 }}>
        <DS.DateInput />
      </div>
    </div>
  </DS.VStack>
);
Basic.decorators = [withDropdownRoom];
Basic.parameters = { layout: 'padded' };

export const WithIcon: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithIcon (from components/DateInput/DateInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={24}>
        <DS.VStack gap={12}>
          <span className='sb-annotation'>Without icon</span>
          <DS.DateInput showIcon={false} />
        </DS.VStack>
        <DS.VStack gap={12}>
          <span className='sb-annotation'>With icon</span>
          <DS.DateInput />
        </DS.VStack>
      </DS.HStack>
    </div>
  </DS.VStack>
);

const sampleDate = new DS.CalendarDate(2026, 1, 1);

export const States: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: States (from components/DateInput/DateInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={24}>
        <DS.VStack gap={12}>
          <span className='sb-annotation'>Default</span>
          <DS.DateInput />
          <DS.DateInput defaultValue={sampleDate} />
        </DS.VStack>
        <DS.VStack gap={12}>
          <span className='sb-annotation'>Disabled</span>
          <DS.DateInput disabled />
          <DS.DateInput disabled defaultValue={sampleDate} />
        </DS.VStack>
        <DS.VStack gap={12}>
          <span className='sb-annotation'>Error</span>
          <DS.DateInput error />
          <DS.DateInput error defaultValue={sampleDate} />
        </DS.VStack>
      </DS.HStack>
    </div>
  </DS.VStack>
);

export const Sizes: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Sizes (from components/DateInput/DateInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={24}>
        <DS.VStack gap={16}>
          <DS.VStack gap={4}>
            <span className='sb-annotation'>Default (36px)</span>
            <DS.DateInput size='default' />
          </DS.VStack>
          <DS.VStack gap={4}>
            <span className='sb-annotation'>Medium (32px)</span>
            <DS.DateInput size='medium' />
          </DS.VStack>
          <DS.VStack gap={4}>
            <span className='sb-annotation'>Small (24px)</span>
            <DS.DateInput size='small' />
          </DS.VStack>
        </DS.VStack>
        <DS.VStack gap={16}>
          <DS.VStack gap={4}>
            <span className='sb-annotation'>Default filled</span>
            <DS.DateInput size='default' defaultValue={sampleDate} />
          </DS.VStack>
          <DS.VStack gap={4}>
            <span className='sb-annotation'>Medium filled</span>
            <DS.DateInput size='medium' defaultValue={sampleDate} />
          </DS.VStack>
          <DS.VStack gap={4}>
            <span className='sb-annotation'>Small filled</span>
            <DS.DateInput size='small' defaultValue={sampleDate} />
          </DS.VStack>
        </DS.VStack>
      </DS.HStack>
    </div>
  </DS.VStack>
);

const sampleDateTime = new DS.CalendarDateTime(2026, 1, 1, 22, 0);

export const Filled: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Filled (from components/DateInput/DateInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={16}>
        <DS.VStack gap={4}>
          <span className='sb-annotation'>Date</span>
          <DS.DateInput defaultValue={sampleDate} />
        </DS.VStack>
        <DS.DateFormatProvider order='day-first' hourCycle={24}>
          <DS.VStack gap={4}>
            <span className='sb-annotation'>Date + time (24h)</span>
            <DS.DateInput granularity='minute' defaultValue={sampleDateTime} />
          </DS.VStack>
        </DS.DateFormatProvider>
        <DS.DateFormatProvider order='day-first' hourCycle={12}>
          <DS.VStack gap={4}>
            <span className='sb-annotation'>Date + time (12h)</span>
            <DS.DateInput granularity='minute' defaultValue={sampleDateTime} />
          </DS.VStack>
        </DS.DateFormatProvider>
        <DS.VStack gap={4}>
          <span className='sb-annotation'>Without icon</span>
          <DS.DateInput showIcon={false} defaultValue={sampleDate} />
        </DS.VStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const Granularity: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Granularity (from components/DateInput/DateInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={24}>
        <DS.DateFormatProvider order='day-first' hourCycle={12}>
          <DS.VStack gap={12}>
            <span className='sb-annotation'>12-hour format</span>
            <DS.DateInput placeholder='day' granularity='day' />
            <DS.DateInput placeholder='hour' granularity='hour' />
            <DS.DateInput placeholder='minute' granularity='minute' />
            <DS.DateInput placeholder='second' granularity='second' />
          </DS.VStack>
        </DS.DateFormatProvider>
        <DS.DateFormatProvider order='day-first' hourCycle={24}>
          <DS.VStack gap={12}>
            <span className='sb-annotation'>24-hour format</span>
            <DS.DateInput placeholder='day' granularity='day' />
            <DS.DateInput placeholder='hour' granularity='hour' />
            <DS.DateInput placeholder='minute' granularity='minute' />
            <DS.DateInput placeholder='second' granularity='second' />
          </DS.VStack>
        </DS.DateFormatProvider>
      </DS.HStack>
    </div>
  </DS.VStack>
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
  // DS: WithFieldComponents (from components/DateInput/DateInput.stories.tsx)
  const [dsValue, setDsValue] = useState<DS.CalendarDate | null>(null);
  const [dsErrorValue, setDsErrorValue] = useState<DS.CalendarDate | null>(
    DS.today(DS.getLocalTimeZone()),
  );
  const handleDsSetNow = () => {
    setDsValue(DS.today(DS.getLocalTimeZone()));
  };

  return (
    <DS.VStack gap={32}>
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
        <DS.VStack gap={24}>
          <DS.Field>
            <DS.FieldLabel>
              Label
              <DSField.FieldAction onClick={handleDsSetNow}>Set now</DSField.FieldAction>
            </DS.FieldLabel>
            <DS.DateInput
              placeholder='Select a date'
              value={dsValue}
              onChange={v => setDsValue(v as DS.CalendarDate | null)}
            />
            <DS.FieldDescription>This is an input description.</DS.FieldDescription>
          </DS.Field>
          <DS.Field invalid>
            <DS.FieldLabel>Label</DS.FieldLabel>
            <DS.DateInput
              error
              value={dsErrorValue}
              onChange={v => setDsErrorValue(v as DS.CalendarDate | null)}
            />
            <DS.FieldError>An error message.</DS.FieldError>
          </DS.Field>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

export const DateOrderComparison: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: DateOrderComparison (from components/DateInput/DateInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={32}>
        <DS.DateFormatProvider order='day-first' hourCycle={24}>
          <DS.VStack gap={12}>
            <span className='sb-annotation'>Day first — DD MMM YYYY</span>
            <DS.DateInput />
            <DS.DateInput defaultValue={sampleDate} />
            <DS.DateInput granularity='minute' defaultValue={sampleDateTime} />
          </DS.VStack>
        </DS.DateFormatProvider>
        <DS.DateFormatProvider order='month-first' hourCycle={24}>
          <DS.VStack gap={12}>
            <span className='sb-annotation'>Month first — MMM DD YYYY</span>
            <DS.DateInput />
            <DS.DateInput defaultValue={sampleDate} />
            <DS.DateInput granularity='minute' defaultValue={sampleDateTime} />
          </DS.VStack>
        </DS.DateFormatProvider>
      </DS.HStack>
    </div>
  </DS.VStack>
);
DateOrderComparison.parameters = { layout: 'padded' };

export const HourCycleByContext: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: HourCycleByContext (from components/DateInput/DateInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={32}>
        <DS.DateFormatProvider order='day-first' hourCycle={12}>
          <DS.VStack gap={12}>
            <span className='sb-annotation'>12-hour (AM/PM)</span>
            <DS.DateInput granularity='minute' defaultValue={sampleDateTime} />
            <DS.DateInput granularity='second' defaultValue={sampleDateTime} />
          </DS.VStack>
        </DS.DateFormatProvider>
        <DS.DateFormatProvider order='day-first' hourCycle={24}>
          <DS.VStack gap={12}>
            <span className='sb-annotation'>24-hour</span>
            <DS.DateInput granularity='minute' defaultValue={sampleDateTime} />
            <DS.DateInput granularity='second' defaultValue={sampleDateTime} />
          </DS.VStack>
        </DS.DateFormatProvider>
      </DS.HStack>
    </div>
  </DS.VStack>
);
HourCycleByContext.parameters = { layout: 'padded' };

export const ReadOnly: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: ReadOnly (from components/DateInput/DateInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={24}>
        <DS.VStack gap={12}>
          <span className='sb-annotation'>Date</span>
          <DS.DateInput readOnly defaultValue={sampleDate} data-testid='date-input-read-only' />
        </DS.VStack>
        <DS.VStack gap={12}>
          <span className='sb-annotation'>Date + time</span>
          <DS.DateInput
            readOnly
            granularity='minute'
            defaultValue={sampleDateTime}
            data-testid='date-input-read-only-datetime'
          />
        </DS.VStack>
      </DS.HStack>
    </div>
  </DS.VStack>
);
ReadOnly.parameters = { layout: 'padded' };
