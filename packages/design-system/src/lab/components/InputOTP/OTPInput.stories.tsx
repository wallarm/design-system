import { type FC, useState } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  OTPInput as DsOTPInput,
  type OTPInputProps as DsOTPInputProps,
} from '../../../components/InputOTP/OTPInput';
import * as ArkStories from '../../../components/InputOTP/OTPInput.stories';
import { VStack } from '../../../components/Stack';
import { Field, FieldLabel } from '../Field';
import { OTPInput, type OTPInputProps } from './index';

const DESCRIPTION = [
  'The lab OTPInput (behaviors `otpInput` primitive on the Zag pin-input model, R128) above, the DS `OTPInput` story (Ark) below, in the same state. Story args go to both halves.',
  'Same markup and classes as DS: a root `div` with the rest props and `data-testid` (the wrapper-level analytics target, R71), the cells in groups of `groupSize` with `aria-hidden` separators, then a hidden input (`sr-only`, no inline style). Final API (R142): the value is the joined `string` (DS: `string[]`); `onValueChange(value, details)` with `reason` `input-change` / `paste` and `cancel()`; `onValueCommit(value, { reason, event })` (DS `onValueComplete`); `onValueInvalid(value, { index, event })`; `invalid` (DS `error`). Story args go to the DS half as `error` and an array `defaultValue`.',
  'Zag behavior: focus moves a microtask later and is clamped to the first empty cell; the Tab stop is the first empty cell; Backspace and Delete splice; End goes to the last filled cell; a paste is checked whole and applied a frame later; `pattern` is unanchored.',
  'Not copied (R129): an invalid Field never reaching the cells (O1: here `invalid ?? field.invalid`); a `FieldLabel` click focusing the hidden input, so typing fills nothing (O2: here focus moves on to the tab-stop cell); `readOnly` still letting Backspace, Delete and paste edit (O4). Copied: the Field description on the `aria-hidden` hidden input (O3). Dropped: `asChild`, `ids`, `dir`; the root `id` lands verbatim (DS: `pin-input:${id}`).',
].join(' ');

// The props both halves take, so the same args reach the lab and the Ark OTPInput.
type SharedArgs = Pick<
  OTPInputProps,
  | 'type'
  | 'count'
  | 'groupSize'
  | 'separator'
  | 'placeholder'
  | 'invalid'
  | 'disabled'
  | 'readOnly'
  | 'mask'
  | 'otp'
  | 'defaultValue'
  | 'onValueChange'
  | 'onValueCommit'
>;

// DS args in the lab API (otp-input-api B1, B3, B5); the DS callbacks have other shapes.
const toLab = ({
  error,
  defaultValue,
  onValueChange: _change,
  onValueComplete: _complete,
  onValueInvalid: _invalid,
  ...rest
}: Partial<DsOTPInputProps>): SharedArgs => ({
  ...rest,
  ...(error === undefined ? {} : { invalid: error }),
  ...(defaultValue === undefined ? {} : { defaultValue: defaultValue.join('') }),
});
// The lab args for the DS half: `invalid` → `error`, the value split into cells.
const toDs = ({
  invalid,
  defaultValue,
  onValueChange: _change,
  onValueCommit: _commit,
  ...rest
}: SharedArgs): Partial<DsOTPInputProps> => ({
  ...rest,
  ...(invalid === undefined ? {} : { error: invalid }),
  ...(defaultValue === undefined ? {} : { defaultValue: defaultValue.split('') }),
});

const { error: dsErrorArgType, ...dsArgTypes } = ArkStories.default.argTypes;

const meta = {
  title: 'Behaviors/Components/OTPInput',
  component: OTPInput,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  args: {
    ...toLab(ArkStories.default.args),
    readOnly: false,
    onValueChange: fn(),
    onValueCommit: fn(),
  },
  argTypes: { ...dsArgTypes, invalid: dsErrorArgType, readOnly: { control: 'boolean' } },
} satisfies Meta<typeof OTPInput>;

export default meta;

type Story = StoryFn<SharedArgs>;

// The DS StoryFn story and the WithField render, as components next to the lab version.
const DsBasic = ArkStories.Basic as unknown as FC<Partial<DsOTPInputProps>>;
const DsWithField = ArkStories.WithField.render as unknown as FC<Partial<DsOTPInputProps>>;
// The DS StoryObj stories' args.
const dsArgs = (story: { args?: Partial<DsOTPInputProps> }) => story.args ?? {};

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <OTPInput {...args} data-testid='lab-otp-input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsBasic {...toDs(args)} />
    </div>
  </VStack>
);

export const Disabled: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <OTPInput {...args} {...toLab(dsArgs(ArkStories.Disabled))} data-testid='lab-otp-input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsOTPInput {...toDs(args)} {...dsArgs(ArkStories.Disabled)} />
    </div>
  </VStack>
);

export const WithError: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <OTPInput {...args} {...toLab(dsArgs(ArkStories.WithError))} data-testid='lab-otp-input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsOTPInput {...toDs(args)} {...dsArgs(ArkStories.WithError)} />
    </div>
  </VStack>
);

export const Numeric: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <OTPInput {...args} {...toLab(dsArgs(ArkStories.Numeric))} data-testid='lab-otp-input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsOTPInput {...toDs(args)} {...dsArgs(ArkStories.Numeric)} />
    </div>
  </VStack>
);

export const Masked: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <OTPInput {...args} {...toLab(dsArgs(ArkStories.Masked))} data-testid='lab-otp-input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsOTPInput {...toDs(args)} {...dsArgs(ArkStories.Masked)} />
    </div>
  </VStack>
);

/** The lab Field: a label click focuses the tab-stop cell (O2 fixed). */
export const WithField: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className='w-320'>
      <p className={label}>Lab</p>
      <Field required>
        <FieldLabel>Label</FieldLabel>
        <OTPInput {...args} data-testid='lab-otp-input' />
      </Field>
    </div>
    <div data-testid='ds' className='w-320'>
      <p className={label}>DS</p>
      <DsWithField {...toDs(args)} />
    </div>
  </VStack>
);

/** Probe-only: a controlled value. `Accept` off ignores every change, so the cells keep the state. */
export const Controlled: StoryFn<SharedArgs & { accept: boolean }> = ({ accept, ...args }) => {
  const [value, setValue] = useState('12');
  const handleValueChange = (next: string) => {
    if (accept) setValue(next);
  };
  return (
    <div data-testid='lab'>
      <OTPInput
        {...args}
        value={value}
        onValueChange={handleValueChange}
        data-testid='lab-otp-input'
      />
      <p className={label} data-testid='value'>
        {value}
      </p>
    </div>
  );
};

Controlled.args = { accept: true };
Controlled.argTypes = { accept: { control: 'boolean' } };
