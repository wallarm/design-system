import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { OTPInput as DsOTPInput } from '../../components/InputOTP/OTPInput';
import * as ArkStories from '../../components/InputOTP/OTPInput.stories';
import { VStack } from '../../components/Stack';
import { Field, FieldLabel } from '../Field';
import { OTPInput, type OTPInputProps } from './index';

const DESCRIPTION = [
  'The lab OTPInput (behaviors `otpInput` primitive on the Zag pin-input model, R128) above, the DS `OTPInput` story (Ark) below, in the same state. Story args go to both halves.',
  'Same markup and classes as DS: a root `div` with the rest props and `data-testid` (the wrapper-level analytics target, R71), the cells in groups of `groupSize` with `aria-hidden` separators, then a hidden input (`sr-only`, no inline style). The value is `string[]`; `onValueChange({ value, valueAsString, reason })`, `onValueComplete({ value, valueAsString })`, `onValueInvalid({ value, index })`.',
  'Zag behavior: focus moves a microtask later and is clamped to the first empty cell; the Tab stop is the first empty cell; Backspace and Delete splice; End goes to the last filled cell; a paste is checked whole and applied a frame later; `pattern` is unanchored.',
  'Not copied (R129): an invalid Field never reaching the cells (O1: here `error ?? field.invalid`); a `FieldLabel` click focusing the hidden input, so typing fills nothing (O2: here focus moves on to the tab-stop cell); `readOnly` still letting Backspace, Delete and paste edit (O4). Copied: the Field description on the `aria-hidden` hidden input (O3). Dropped: `asChild`, `ids`, `dir`; the root `id` lands verbatim (DS: `pin-input:${id}`).',
].join(' ');

// The props both halves take, so the same args reach the lab and the Ark OTPInput.
type SharedArgs = Pick<
  OTPInputProps,
  | 'type'
  | 'count'
  | 'groupSize'
  | 'separator'
  | 'placeholder'
  | 'error'
  | 'disabled'
  | 'readOnly'
  | 'mask'
  | 'otp'
  | 'defaultValue'
  | 'onValueComplete'
>;

const meta = {
  title: 'Behaviors Lab/Components/OTPInput',
  component: OTPInput,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  args: { ...ArkStories.default.args, readOnly: false },
  argTypes: { ...ArkStories.default.argTypes, readOnly: { control: 'boolean' } },
} satisfies Meta<typeof OTPInput>;

export default meta;

type Story = StoryFn<SharedArgs>;

// The DS StoryFn story and the WithField render, as components next to the lab version.
const DsBasic = ArkStories.Basic as unknown as FC<SharedArgs>;
const DsWithField = ArkStories.WithField.render as unknown as FC<SharedArgs>;
// The DS StoryObj stories' args.
const dsArgs = (story: { args?: object }) => story.args as SharedArgs;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <OTPInput {...args} data-testid='lab-otp-input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsBasic {...args} />
    </div>
  </VStack>
);

export const Disabled: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <OTPInput {...args} {...dsArgs(ArkStories.Disabled)} data-testid='lab-otp-input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsOTPInput {...args} {...dsArgs(ArkStories.Disabled)} />
    </div>
  </VStack>
);

export const WithError: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <OTPInput {...args} {...dsArgs(ArkStories.WithError)} data-testid='lab-otp-input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsOTPInput {...args} {...dsArgs(ArkStories.WithError)} />
    </div>
  </VStack>
);

export const Numeric: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <OTPInput {...args} {...dsArgs(ArkStories.Numeric)} data-testid='lab-otp-input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsOTPInput {...args} {...dsArgs(ArkStories.Numeric)} />
    </div>
  </VStack>
);

export const Masked: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <OTPInput {...args} {...dsArgs(ArkStories.Masked)} data-testid='lab-otp-input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsOTPInput {...args} {...dsArgs(ArkStories.Masked)} />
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
      <DsWithField {...args} />
    </div>
  </VStack>
);

/** Probe-only: a controlled value. `Accept` off ignores every change, so the cells keep the state. */
export const Controlled: StoryFn<SharedArgs & { accept: boolean }> = ({ accept, ...args }) => {
  const [value, setValue] = useState<string[]>(['1', '2']);
  const handleValueChange: OTPInputProps['onValueChange'] = details => {
    if (accept) setValue(details.value);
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
        {value.join('')}
      </p>
    </div>
  );
};

Controlled.args = { accept: true };
Controlled.argTypes = { accept: { control: 'boolean' } };
