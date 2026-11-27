import type { FC } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Input as DsInput } from '../../components/Input/Input';
import * as DsInputStories from '../../components/Input/Input.stories';
import { HStack, VStack } from '../../components/Stack';
import { Input, type InputProps } from './index';

const DESCRIPTION = [
  'The lab Input (a native `<input>` on the lab Field) above, the DS `Input` story below, in the same state. Story args go to both halves.',
  'Same markup and classes as DS, `aria-invalid` and `aria-disabled` always rendered as `"true"` / `"false"` (R61). There is no text-field primitive: DS Input has no behavior beyond the native element (R62).',
  'In a lab Field it is the Field’s control part: it takes the control id, the mounted description and error references and the Field’s `invalid` / `disabled` / `readOnly` / `required`, and its own defined props win key by key, so `error={false}` and `disabled={false}` override the Field and `undefined` never erases it (R56). Its own `id` stays, and the `FieldLabel` follows it (Ark leaves `htmlFor` dangling, R57).',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/Input',
  component: Input,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  args: {
    onChange: fn(),
    placeholder: 'Placeholder',
  },
  argTypes: {
    error: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryFn<InputProps>;

// The DS StoryFn stories, rendered as components next to the lab version, with the same args.
const DsStories = DsInputStories as unknown as Record<'Sizes', FC<InputProps>>;
// The DS StoryObj stories' args; the meta args are the lab's (the same).
const {
  Basic: DsBasic,
  Disabled: DsDisabled,
  WithValue: DsWithValue,
  WithError: DsWithError,
} = DsInputStories;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Input {...args} data-testid='input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsInput {...args} {...DsBasic.args} />
    </div>
  </VStack>
);

export const Sizes: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={16} align='start'>
        <Input {...args} size='default' />
        <Input {...args} size='medium' />
        <Input {...args} size='small' />
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.Sizes {...args} />
    </div>
  </VStack>
);

/** The pseudo-states addon draws `:focus-visible` on both halves. */
export const Focused: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Input {...args} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsInput {...args} />
    </div>
  </VStack>
);
Focused.parameters = DsInputStories.Focused.parameters;

export const Disabled: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Input {...args} {...DsDisabled.args} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsInput {...args} {...DsDisabled.args} />
    </div>
  </VStack>
);

export const WithValue: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Input {...args} {...DsWithValue.args} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsInput {...args} {...DsWithValue.args} />
    </div>
  </VStack>
);

export const WithError: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Input {...args} {...DsWithError.args} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsInput {...args} {...DsWithError.args} />
    </div>
  </VStack>
);
