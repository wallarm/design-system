import { type SubmitEvent, useState } from 'react';

import type {
  NumberInputChangeDetails,
  NumberInputCommitDetails,
  NumberInputInvalidDetails,
} from '@wallarm-org/behaviors';
import {
  NumberInputControl,
  NumberInputDecrementTrigger,
  NumberInputIncrementTrigger,
  NumberInputInput,
  NumberInputRoot,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronDown, ChevronUp } from './icons';

const meta = {
  title: 'Behaviors/Primitives/NumberInput',
  component: NumberInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof NumberInputRoot>;

export default meta;

/** Focus the field and press Up Arrow: 5 becomes 6. Shift+Up Arrow steps by 10 and stops at 10, where the up stepper turns off. Home and End go to 0 and 10. Hold a stepper to repeat. */
export const Basic: StoryFn<typeof meta> = () => (
  <NumberInputRoot defaultValue={5} min={0} max={10} data-testid='number-input'>
    <NumberInputInput aria-label='Quantity' />
    <NumberInputControl>
      <NumberInputIncrementTrigger>
        <ChevronUp />
      </NumberInputIncrementTrigger>
      <NumberInputDecrementTrigger>
        <ChevronDown />
      </NumberInputDecrementTrigger>
    </NumberInputControl>
  </NumberInputRoot>
);

/** Select the price, type 1000 and press Enter: the field shows $1,000.00 and the lines below read 1000, with the reason of each change and the last commit. Letters never get in. */
export const Currency: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<number | null>(99.99);
  const [reason, setReason] = useState('—');
  const [committed, setCommitted] = useState('—');

  const handleValueChange = (next: number | null, details: NumberInputChangeDetails) => {
    setValue(next);
    setReason(details.reason);
  };
  const handleValueCommit = (_next: number | null, details: NumberInputCommitDetails) =>
    setCommitted(details.valueAsString);

  return (
    <>
      <NumberInputRoot
        value={value}
        onValueChange={handleValueChange}
        onValueCommit={handleValueCommit}
        step={0.01}
        formatOptions={{ style: 'currency', currency: 'USD' }}
        data-testid='number-input-currency'
      >
        <NumberInputInput aria-label='Price' />
        <NumberInputControl>
          <NumberInputIncrementTrigger>
            <ChevronUp />
          </NumberInputIncrementTrigger>
          <NumberInputDecrementTrigger>
            <ChevronDown />
          </NumberInputDecrementTrigger>
        </NumberInputControl>
      </NumberInputRoot>
      <output data-testid='number-input-value'>
        Value: {String(value)}, last change: {reason}, committed: {committed}
      </output>
    </>
  );
};

/** German number format and stepper names: `locale='de-DE'` shows 12,5 %, and `translations` names the steppers. Up Arrow steps by 0.01, a percent's step. */
export const Locale: StoryFn<typeof meta> = () => (
  <NumberInputRoot
    defaultValue={0.125}
    locale='de-DE'
    formatOptions={{ style: 'percent', maximumFractionDigits: 1 }}
    translations={{ increment: 'Erhöhen', decrement: 'Verringern' }}
    data-testid='number-input-locale'
  >
    <NumberInputInput aria-label='Anteil' />
    <NumberInputControl>
      <NumberInputIncrementTrigger>
        <ChevronUp />
      </NumberInputIncrementTrigger>
      <NumberInputDecrementTrigger>
        <ChevronDown />
      </NumberInputDecrementTrigger>
    </NumberInputControl>
  </NumberInputRoot>
);

/** Focus the field and scroll up: 10 becomes 11, past the max, the border turns red and the line below says why. The up stepper stays on, and a blur keeps 11. */
export const WheelAndOverflow: StoryFn<typeof meta> = () => {
  const [problem, setProblem] = useState('in range');

  const handleValueInvalid = (_value: number | null, details: NumberInputInvalidDetails) =>
    setProblem(`${details.reason} at ${details.valueAsString}`);

  return (
    <>
      <NumberInputRoot
        defaultValue={10}
        min={0}
        max={10}
        allowMouseWheel
        allowOverflow
        onValueInvalid={handleValueInvalid}
        data-testid='number-input-overflow'
      >
        <NumberInputInput aria-label='Retries' />
        <NumberInputControl>
          <NumberInputIncrementTrigger>
            <ChevronUp />
          </NumberInputIncrementTrigger>
          <NumberInputDecrementTrigger>
            <ChevronDown />
          </NumberInputDecrementTrigger>
        </NumberInputControl>
      </NumberInputRoot>
      <output data-testid='number-input-problem'>{problem}</output>
    </>
  );
};

/** Press a stepper and hold it: it steps once (`spinOnPress={false}`), and focus stays on the page (`focusInputOnChange={false}`). In the field, Shift+Up Arrow steps by 5 (`largeStep`) and Alt+Up Arrow by 0.5 (`smallStep`). Type 50 and Tab away: the field keeps 50 (`clampValueOnBlur={false}`), and turns invalid. */
export const Steps: StoryFn<typeof meta> = () => (
  <NumberInputRoot
    defaultValue={2}
    min={0}
    max={20}
    step={1}
    largeStep={5}
    smallStep={0.5}
    spinOnPress={false}
    focusInputOnChange={false}
    clampValueOnBlur={false}
    data-testid='number-input-steps'
  >
    <NumberInputInput aria-label='Workers' />
    <NumberInputControl>
      <NumberInputIncrementTrigger>
        <ChevronUp />
      </NumberInputIncrementTrigger>
      <NumberInputDecrementTrigger>
        <ChevronDown />
      </NumberInputDecrementTrigger>
    </NumberInputControl>
  </NumberInputRoot>
);

/** `invalid` from the page marks the field whatever its value. Disabled takes the field and both steppers out; read-only keeps the field focusable, but no key, wheel or stepper changes it. */
export const States: StoryFn<typeof meta> = () => (
  <>
    <NumberInputRoot defaultValue={3} invalid data-testid='number-input-invalid'>
      <NumberInputInput aria-label='Invalid quantity' />
      <NumberInputControl>
        <NumberInputIncrementTrigger>
          <ChevronUp />
        </NumberInputIncrementTrigger>
        <NumberInputDecrementTrigger>
          <ChevronDown />
        </NumberInputDecrementTrigger>
      </NumberInputControl>
    </NumberInputRoot>
    <NumberInputRoot defaultValue={3} disabled data-testid='number-input-disabled'>
      <NumberInputInput aria-label='Disabled quantity' />
      <NumberInputControl>
        <NumberInputIncrementTrigger>
          <ChevronUp />
        </NumberInputIncrementTrigger>
        <NumberInputDecrementTrigger>
          <ChevronDown />
        </NumberInputDecrementTrigger>
      </NumberInputControl>
    </NumberInputRoot>
    <NumberInputRoot defaultValue={3} readOnly data-testid='number-input-readonly'>
      <NumberInputInput aria-label='Read-only quantity' />
      <NumberInputControl>
        <NumberInputIncrementTrigger>
          <ChevronUp />
        </NumberInputIncrementTrigger>
        <NumberInputDecrementTrigger>
          <ChevronDown />
        </NumberInputDecrementTrigger>
      </NumberInputControl>
    </NumberInputRoot>
  </>
);

/** Clear the field and press Save: `required` stops the submit. Type 8 and press Save: the line shows what the form sent under `name`. Reset brings back 3. */
export const InForm: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('nothing yet');

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('replicas');
    setSent(typeof value === 'string' ? value : '');
  };

  return (
    <form onSubmit={handleSubmit} data-testid='number-input-form'>
      <NumberInputRoot defaultValue={3} min={1} max={10} name='replicas' required>
        <NumberInputInput aria-label='Replicas' />
        <NumberInputControl>
          <NumberInputIncrementTrigger>
            <ChevronUp />
          </NumberInputIncrementTrigger>
          <NumberInputDecrementTrigger>
            <ChevronDown />
          </NumberInputDecrementTrigger>
        </NumberInputControl>
      </NumberInputRoot>
      <button type='reset'>Reset</button>
      <button type='submit'>Save</button>
      <output data-testid='number-input-sent'>Sent: {sent}</output>
    </form>
  );
};
