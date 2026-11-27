import type { FC } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { NumberInput as DsNumberInput } from '../../components/NumberInput/NumberInput';
import * as DsNumberInputStories from '../../components/NumberInput/NumberInput.stories';
import { HStack, VStack } from '../../components/Stack';
import { NumberInput, type NumberInputProps } from './index';

const DESCRIPTION = [
  'The lab NumberInput (behaviors `numberInput` primitive: UI SDK mechanics, Zag results) above, the DS `NumberInput` story (Ark) below, in the same state. Story args go to both halves.',
  'Same markup and classes as DS: a root `div` with the rest props and `data-testid` (the wrapper-level analytics target, R71), a `spinbutton` input, a control group and two steppers out of the Tab order, named `increment value` / `decrease value`. The value is a string (default `"0"`, as DS); an empty field has no `aria-valuenow`.',
  'Keys as Zag (R68): ArrowUp/Down step by `step`, Shift by `largeStep`, Alt by `smallStep`, Ctrl/Meta by `step`; Home/End go to `min`/`max` (skipped with Ctrl, Meta or Alt); Page keys do nothing; Enter formats without clamping, blur formats and clamps. A stepper press steps once, then repeats after 300 ms every 50 ms, and stops at a bound. The wheel steps only with `allowMouseWheel` while focused. The caret keeps its place across a reformat. `Intl` formats without `@internationalized/number` (R69).',
  'API differences (R67): the callbacks take the lab shapes — `onValueChange(value, { valueAsNumber, reason, event, cancel() })`, `onValueCommit(value, { valueAsNumber, reason })`, `onValueInvalid({ reason, value, valueAsNumber })`, `onFocusChange(focused)`; Ark’s `ids`, `asChild`, `dir` and `className` are dropped. In a lab Field the input is the control part (R70): the control id, `aria-describedby`, `aria-errormessage` while invalid, and `disabled` / `readOnly` / `required` under its own props; `invalid = error ?? field.invalid`.',
  'Zag / Ark bugs not copied: no `aria-errormessage` in an invalid Field with a mounted `FieldError` (N14); `onValueCommit` and `onFocusChange(false)` after a clamping blur report the value from before the clamp (N11); `onValueInvalid` also fires on the way back into range, with a wrong reason (N11); `data-focus` stays on the root after a stepper click with `focusInputOnChange={false}` and no focus (N9); `onFocusChange` fires on Enter and on a stepper press without focus; `button.click()` on a stepper does nothing (the lab steps once, N9). Deliberate differences: unparsable text (`-`, `.`) on commit goes back to the last value (Zag empties the field); a pasted or multi-character insert is checked as a whole; the wheel does nothing while read-only.',
].join(' ');

// The props both halves take, so the same args reach the lab and the Ark NumberInput.
type SharedArgs = Pick<
  NumberInputProps,
  | 'onChange'
  | 'defaultValue'
  | 'value'
  | 'min'
  | 'max'
  | 'step'
  | 'largeStep'
  | 'smallStep'
  | 'allowMouseWheel'
  | 'allowOverflow'
  | 'clampValueOnBlur'
  | 'focusInputOnChange'
  | 'spinOnPress'
  | 'formatOptions'
  | 'locale'
  | 'name'
  | 'required'
  | 'readOnly'
  | 'disabled'
  | 'error'
  | 'size'
  | 'data-testid'
>;

const meta = {
  title: 'Behaviors Lab/Components/NumberInput',
  component: NumberInput,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  args: {
    onChange: fn(),
  },
  argTypes: {
    error: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    required: { control: 'boolean' },
    defaultValue: { control: 'text' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    largeStep: { control: 'number' },
    smallStep: { control: 'number' },
    allowMouseWheel: { control: 'boolean' },
    allowOverflow: { control: 'boolean' },
    clampValueOnBlur: { control: 'boolean' },
    focusInputOnChange: { control: 'boolean' },
    spinOnPress: { control: 'boolean' },
    name: { control: 'text' },
  },
} satisfies Meta<typeof NumberInput>;

export default meta;

type Story = StoryFn<SharedArgs>;

// The DS StoryFn stories, rendered as components next to the lab version, with the same args.
const DsStories = DsNumberInputStories as unknown as Record<'Sizes', FC<SharedArgs>>;
// The DS StoryObj stories' args, which both halves take; the meta args are the lab's (the same).
const dsArgs = (story: { args?: object }) => story.args as SharedArgs;
const DsBasic = dsArgs(DsNumberInputStories.Basic);
const DsDisabled = dsArgs(DsNumberInputStories.Disabled);
const DsWithValue = dsArgs(DsNumberInputStories.WithValue);
const DsWithError = dsArgs(DsNumberInputStories.WithError);

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <NumberInput {...args} data-testid='lab-number-input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsNumberInput {...args} {...DsBasic} />
    </div>
  </VStack>
);

export const Sizes: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={16} align='start'>
        <NumberInput {...args} size='default' />
        <NumberInput {...args} size='medium' />
        <NumberInput {...args} size='small' />
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.Sizes {...args} />
    </div>
  </VStack>
);

export const Disabled: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <NumberInput {...args} {...DsDisabled} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsNumberInput {...args} {...DsDisabled} />
    </div>
  </VStack>
);

/** Controlled with no handler, as DS: steps and typing go back to `999` on commit. */
export const WithValue: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <NumberInput {...args} {...DsWithValue} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsNumberInput {...args} {...DsWithValue} />
    </div>
  </VStack>
);

export const WithError: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <NumberInput {...args} {...DsWithError} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsNumberInput {...args} {...DsWithError} />
    </div>
  </VStack>
);
