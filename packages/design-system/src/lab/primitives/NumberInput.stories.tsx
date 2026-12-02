import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  NumberInputControl,
  NumberInputDecrementTrigger,
  NumberInputIncrementTrigger,
  NumberInputInput,
  NumberInputRoot,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/NumberInput',
  component: NumberInputRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled NumberInput primitive on the behaviors kernel (ported from UI SDK, with Zag’s results, measured on the Ark NumberInput). The input is a `spinbutton` with `aria-valuenow` / `aria-valuemin` / `aria-valuemax` (no `aria-valuenow` while empty); the steppers are `tabindex=-1` buttons that `aria-controls` it. ArrowUp/Down step by `step`, Shift by `largeStep`, Alt by `smallStep`; Home/End go to the bounds; Enter formats, blur formats and clamps. A stepper press steps once and repeats after 300 ms every 50 ms until release, leave or a bound (where it goes `disabled`). Typing is checked on `beforeinput`, so a character that cannot make a number never gets in; the caret keeps its place across a reformat. `formatOptions` is `Intl.NumberFormat`’s. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof NumberInputRoot>;

export default meta;

const rootClass =
  'flex h-32 w-200 rounded-8 border border-border-primary data-invalid:border-border-danger data-disabled:opacity-50 data-focus:ring-3 data-focus:ring-focus-primary';
const inputClass = 'min-w-0 flex-1 bg-transparent px-8 text-sm outline-none';
const controlClass = 'flex flex-col border-l border-border-primary';
const triggerClass = 'flex-1 px-6 text-xs leading-none disabled:opacity-40';

export const Basic: StoryFn<typeof meta> = () => (
  <NumberInputRoot
    defaultValue={5}
    min={0}
    max={10}
    data-testid='number-input'
    className={rootClass}
  >
    <NumberInputInput aria-label='Quantity' className={inputClass} />
    <NumberInputControl className={controlClass}>
      <NumberInputIncrementTrigger className={triggerClass}>▲</NumberInputIncrementTrigger>
      <NumberInputDecrementTrigger className={triggerClass}>▼</NumberInputDecrementTrigger>
    </NumberInputControl>
  </NumberInputRoot>
);

/** `Intl` currency: typing keeps the raw text, Enter or blur formats it as `$1,000.00`. */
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
        className={rootClass}
      >
        <NumberInputInput aria-label='Price' className={inputClass} />
        <NumberInputControl className={controlClass}>
          <NumberInputIncrementTrigger className={triggerClass}>▲</NumberInputIncrementTrigger>
          <NumberInputDecrementTrigger className={triggerClass}>▼</NumberInputDecrementTrigger>
        </NumberInputControl>
      </NumberInputRoot>
      <output className='text-sm text-text-primary'>Value: {String(value)}</output>
    </div>
  );
};

/** The wheel steps while the input has focus; overflow leaves the range and keeps the steppers. */
export const WheelAndOverflow: StoryFn<typeof meta> = () => (
  <NumberInputRoot
    defaultValue={10}
    min={0}
    max={10}
    allowMouseWheel
    allowOverflow
    data-testid='number-input-overflow'
    className={rootClass}
  >
    <NumberInputInput aria-label='Retries' className={inputClass} />
    <NumberInputControl className={controlClass}>
      <NumberInputIncrementTrigger className={triggerClass}>▲</NumberInputIncrementTrigger>
      <NumberInputDecrementTrigger className={triggerClass}>▼</NumberInputDecrementTrigger>
    </NumberInputControl>
  </NumberInputRoot>
);

export const Disabled: StoryFn<typeof meta> = () => (
  <NumberInputRoot defaultValue={3} disabled data-testid='number-input' className={rootClass}>
    <NumberInputInput aria-label='Quantity' className={inputClass} />
    <NumberInputControl className={controlClass}>
      <NumberInputIncrementTrigger className={triggerClass}>▲</NumberInputIncrementTrigger>
      <NumberInputDecrementTrigger className={triggerClass}>▼</NumberInputDecrementTrigger>
    </NumberInputControl>
  </NumberInputRoot>
);
