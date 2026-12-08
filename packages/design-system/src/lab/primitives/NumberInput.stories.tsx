import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  NumberInputControl,
  NumberInputDecrementTrigger,
  NumberInputIncrementTrigger,
  NumberInputInput,
  NumberInputRoot,
} from '@wallarm-org/behaviors/react';
import { ChevronDown, ChevronUp } from '../../icons';
import {
  cn,
  numberInputFieldRecipe,
  numberInputRecipe,
  numberInputTriggerRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/NumberInput',
  component: NumberInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof NumberInputRoot>;

export default meta;

// The DS NumberInput recipes at the default size. The stepper column keeps its own classes:
// `numberInputControlRecipe` has a physical `border-l`, and `border-s` flips in right to left.
const root = numberInputRecipe({ size: 'default' });
const input = numberInputFieldRecipe({ size: 'default' });
const control = cn(
  'flex flex-col justify-center border-s border-border-primary bg-states-primary-default-alt px-4 py-2',
  '[&_svg]:pointer-events-none [&_svg]:icon-sm [&_svg]:text-icon-secondary',
);
const trigger = numberInputTriggerRecipe({ size: 'default' });
const note = 'text-sm text-text-secondary';

/** Focus the field and press Up Arrow: 5 becomes 6. Shift+Up Arrow steps by 10 and stops at 10, where the up stepper turns off. Home and End go to 0 and 10. Hold a stepper to repeat. */
export const Basic: StoryFn<typeof meta> = () => (
  <NumberInputRoot defaultValue={5} min={0} max={10} data-testid='number-input' className={root}>
    <NumberInputInput aria-label='Quantity' className={input} />
    <NumberInputControl className={control}>
      <NumberInputIncrementTrigger className={trigger}>
        <ChevronUp />
      </NumberInputIncrementTrigger>
      <NumberInputDecrementTrigger className={trigger}>
        <ChevronDown />
      </NumberInputDecrementTrigger>
    </NumberInputControl>
  </NumberInputRoot>
);

/** Select the price, type 1000 and press Enter: the field shows $1,000.00 and the line below reads 1000. Letters never get in. */
export const Currency: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<number | null>(99.99);
  const handleValueChange = (next: number | null) => setValue(next);
  return (
    <div className='flex flex-col gap-8'>
      <NumberInputRoot
        value={value}
        onValueChange={handleValueChange}
        step={0.01}
        formatOptions={{ style: 'currency', currency: 'USD' }}
        data-testid='number-input-currency'
        className={root}
      >
        <NumberInputInput aria-label='Price' className={input} />
        <NumberInputControl className={control}>
          <NumberInputIncrementTrigger className={trigger}>
            <ChevronUp />
          </NumberInputIncrementTrigger>
          <NumberInputDecrementTrigger className={trigger}>
            <ChevronDown />
          </NumberInputDecrementTrigger>
        </NumberInputControl>
      </NumberInputRoot>
      <output className={note}>Value: {String(value)}</output>
    </div>
  );
};

/** Focus the field and scroll up: 10 becomes 11, past the max, and the border turns red. The up stepper stays on, and a blur keeps 11. */
export const WheelAndOverflow: StoryFn<typeof meta> = () => (
  <NumberInputRoot
    defaultValue={10}
    min={0}
    max={10}
    allowMouseWheel
    allowOverflow
    data-testid='number-input-overflow'
    className={root}
  >
    <NumberInputInput aria-label='Retries' className={input} />
    <NumberInputControl className={control}>
      <NumberInputIncrementTrigger className={trigger}>
        <ChevronUp />
      </NumberInputIncrementTrigger>
      <NumberInputDecrementTrigger className={trigger}>
        <ChevronDown />
      </NumberInputDecrementTrigger>
    </NumberInputControl>
  </NumberInputRoot>
);

/** Tab skips the field, and the steppers do nothing. The value still reads clearly. */
export const Disabled: StoryFn<typeof meta> = () => (
  <NumberInputRoot defaultValue={3} disabled data-testid='number-input' className={root}>
    <NumberInputInput aria-label='Quantity' className={input} />
    <NumberInputControl className={control}>
      <NumberInputIncrementTrigger className={trigger}>
        <ChevronUp />
      </NumberInputIncrementTrigger>
      <NumberInputDecrementTrigger className={trigger}>
        <ChevronDown />
      </NumberInputDecrementTrigger>
    </NumberInputControl>
  </NumberInputRoot>
);
