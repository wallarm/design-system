import { type FormEvent, useState } from 'react';

import type { DateRangeInputChangeDetails, DateRangeInputValue } from '@wallarm-org/behaviors';
import {
  DateRangeInputClear,
  DateRangeInputDescription,
  DateRangeInputField,
  DateRangeInputHiddenInput,
  DateRangeInputRoot,
  DateRangeInputSeparator,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ArrowRight, Calendar, X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/DateRangeInput',
  component: DateRangeInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DateRangeInputRoot>;

export default meta;

const logChange = (value: DateRangeInputValue | null, details: DateRangeInputChangeDetails) => {
  // biome-ignore lint/suspicious/noConsole: the story shows what the primitive emits
  console.info('onValueChange', value, details.reason, details.field);
};

/** Click mm in the start and type 01012026: focus crosses into the end. Type 01162026 and the console logs `["2026-01-01", "2026-01-16"]` once. Clear empties both fields. */
export const Dates: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    locale='en-US'
    aria-label='Period'
    name='period'
    data-testid='date-range-input'
    onValueChange={logChange}
  >
    <Calendar />
    <DateRangeInputField />
    <DateRangeInputSeparator>
      <ArrowRight />
    </DateRangeInputSeparator>
    <DateRangeInputField end />
    <DateRangeInputClear>
      <X />
    </DateRangeInputClear>
    <DateRangeInputDescription />
    <DateRangeInputHiddenInput />
    <DateRangeInputHiddenInput end />
  </DateRangeInputRoot>
);

/** Click the start hour and press Up Arrow: 10 becomes 11. Type A or P in the last segment of an end to pick AM or PM. */
export const Minutes: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    locale='en-US'
    aria-label='Maintenance window'
    granularity='minute'
    defaultValue={['2026-01-01T22:00', '2026-01-16T22:00']}
    data-testid='date-range-input'
    onValueChange={logChange}
  >
    <Calendar />
    <DateRangeInputField />
    <DateRangeInputSeparator>
      <ArrowRight />
    </DateRangeInputSeparator>
    <DateRangeInputField end />
    <DateRangeInputClear>
      <X />
    </DateRangeInputClear>
    <DateRangeInputDescription />
    <DateRangeInputHiddenInput />
    <DateRangeInputHiddenInput end />
  </DateRangeInputRoot>
);

/** With `locale='ru-RU'` both ends read дд.мм.гггг. Click the start дд and type 01012026: focus crosses into the end. */
export const Locale: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    aria-label='Период'
    lang='ru-RU'
    locale='ru-RU'
    data-testid='date-range-input'
    onValueChange={logChange}
  >
    <Calendar />
    <DateRangeInputField />
    <DateRangeInputSeparator>
      <ArrowRight />
    </DateRangeInputSeparator>
    <DateRangeInputField end />
    <DateRangeInputClear>
      <X />
    </DateRangeInputClear>
    <DateRangeInputDescription />
    <DateRangeInputHiddenInput />
    <DateRangeInputHiddenInput end />
  </DateRangeInputRoot>
);

/** The page owns the range and prints it. Click the start year and type 2027: the start is after the end, the box turns invalid and the printed range stays. Set the end year to 2027 too and the range updates. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<DateRangeInputValue | null>(['2026-01-01', '2026-01-16']);

  const handleValueChange = (next: DateRangeInputValue | null) => setValue(next);

  return (
    <>
      <p data-testid='date-range-input-value'>Range: {value ? value.join(' → ') : 'none'}</p>
      <DateRangeInputRoot
        locale='en-US'
        aria-label='Period'
        value={value}
        data-testid='date-range-input'
        onValueChange={handleValueChange}
      >
        <Calendar />
        <DateRangeInputField />
        <DateRangeInputSeparator>
          <ArrowRight />
        </DateRangeInputSeparator>
        <DateRangeInputField end />
        <DateRangeInputClear>
          <X />
        </DateRangeInputClear>
        <DateRangeInputDescription />
        <DateRangeInputHiddenInput />
        <DateRangeInputHiddenInput end />
      </DateRangeInputRoot>
    </>
  );
};

/** `invalid` marks the range invalid for the page's own reason, whatever its dates: the box and every segment are invalid, and the description is read with each segment. */
export const Invalid: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    locale='en-US'
    aria-label='Period'
    invalid
    defaultValue={['2026-01-01', '2026-01-16']}
    data-testid='date-range-input'
  >
    <Calendar />
    <DateRangeInputField />
    <DateRangeInputSeparator>
      <ArrowRight />
    </DateRangeInputSeparator>
    <DateRangeInputField end />
    <DateRangeInputClear>
      <X />
    </DateRangeInputClear>
    <DateRangeInputDescription />
    <DateRangeInputHiddenInput />
    <DateRangeInputHiddenInput end />
  </DateRangeInputRoot>
);

/** The range shows but can't change. Press Tab from the page: focus skips the segments, and there is no Clear button. */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    locale='en-US'
    aria-label='Period'
    readOnly
    defaultValue={['2026-01-01', '2026-01-16']}
    data-testid='date-range-input'
  >
    <Calendar />
    <DateRangeInputField />
    <DateRangeInputSeparator>
      <ArrowRight />
    </DateRangeInputSeparator>
    <DateRangeInputField end />
    <DateRangeInputClear>
      <X />
    </DateRangeInputClear>
    <DateRangeInputDescription />
    <DateRangeInputHiddenInput />
    <DateRangeInputHiddenInput end />
  </DateRangeInputRoot>
);

/** Press Tab from the page: focus skips the whole range, and Clear is disabled. */
export const Disabled: StoryFn<typeof meta> = () => (
  <DateRangeInputRoot
    locale='en-US'
    aria-label='Period'
    disabled
    defaultValue={['2026-01-01', '2026-01-16']}
    data-testid='date-range-input'
  >
    <Calendar />
    <DateRangeInputField />
    <DateRangeInputSeparator>
      <ArrowRight />
    </DateRangeInputSeparator>
    <DateRangeInputField end />
    <DateRangeInputClear>
      <X />
    </DateRangeInputClear>
    <DateRangeInputDescription />
    <DateRangeInputHiddenInput />
    <DateRangeInputHiddenInput end />
  </DateRangeInputRoot>
);

/** `startName`, `endName` and `required` in a form. Type both ends and press Enter in a segment: the form submits, and the page prints `from=…&to=…`. Reset goes back to `defaultValue`, empty here. */
export const Form: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('nothing yet');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const entries = [...new FormData(event.currentTarget)];
    setSent(entries.map(([key, value]) => `${key}=${String(value)}`).join('&') || 'nothing');
  };

  return (
    <form onSubmit={handleSubmit} data-testid='date-range-input-form'>
      <DateRangeInputRoot
        locale='en-US'
        aria-label='Stay'
        startName='from'
        endName='to'
        required
        data-testid='date-range-input'
      >
        <Calendar />
        <DateRangeInputField />
        <DateRangeInputSeparator>
          <ArrowRight />
        </DateRangeInputSeparator>
        <DateRangeInputField end />
        <DateRangeInputClear>
          <X />
        </DateRangeInputClear>
        <DateRangeInputDescription />
        <DateRangeInputHiddenInput />
        <DateRangeInputHiddenInput end />
      </DateRangeInputRoot>
      <div>
        <button type='reset'>Reset</button>
        <button type='submit'>Submit</button>
      </div>
      <p data-testid='date-range-input-sent'>Sent: {sent}</p>
    </form>
  );
};
