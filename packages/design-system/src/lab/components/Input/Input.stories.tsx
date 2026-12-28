import type { ComponentProps } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { fn } from 'storybook/test';

import { HStack, VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { Input, type InputProps } from './index';

const DESCRIPTION = [
  'The lab Input (a native `<input>` on the behaviors `input` primitive and the lab Field) above, the DS `Input` story below, in the same state. Story args go to both halves, `invalid` as DS `error`.',
  'Same markup and classes as DS, `aria-invalid` and `aria-disabled` always rendered as `"true"` / `"false"` (R61). It is the behaviors `input` primitive (`InputRoot`): the value stays native, and a form reset returns it to `defaultValue`; `data-filled` and the other `data-*` states it adds are read by no DS class.',
  'In a lab Field it is the Field’s control part: it takes the control id, the mounted description and error references and the Field’s `invalid` / `disabled` / `readOnly` / `required`, and its own defined props win key by key, so `invalid={false}` and `disabled={false}` override the Field and `undefined` never erases it (R56). Its own `id` stays, and the `FieldLabel` follows it (Ark leaves `htmlFor` dangling, R57).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Input',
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
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryFn<InputProps>;

type DsArgs = ComponentProps<typeof DS.Input>;
// The lab args for the DS half: `invalid` → `error`.
const toDs = ({ invalid, ...rest }: InputProps): DsArgs => ({
  ...rest,
  ...(invalid === undefined ? {} : { error: invalid }),
});
// The DS StoryObj stories' args in the lab API: `error` → `invalid`.
const toLab = ({ error, size, ...rest }: DsArgs = {}): InputProps => ({
  ...rest,
  ...(size == null ? {} : { size }),
  ...(error == null ? {} : { invalid: error }),
});

const label = 'text-xs text-text-secondary mb-8';

export const Basic: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Input {...args} data-testid='input' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Input {...toDs(args)} data-testid='input' />
    </div>
  </VStack>
);

export const Sizes: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={16} align='start'>
        <Input {...args} size='default' />
        <Input {...args} size='medium' />
        <Input {...args} size='small' />
      </HStack>
    </div>
    {/* DS: Sizes (from components/Input/Input.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={16} align='start'>
        <DS.Input {...toDs(args)} size='default' />
        <DS.Input {...toDs(args)} size='medium' />
        <DS.Input {...toDs(args)} size='small' />
      </DS.HStack>
    </div>
  </DS.VStack>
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
      <DS.Input {...toDs(args)} />
    </div>
  </VStack>
);
Focused.parameters = { pseudo: { focusVisible: true } };

export const Disabled: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Input {...args} {...toLab({ disabled: true })} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Input {...toDs(args)} disabled />
    </div>
  </VStack>
);

export const WithValue: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Input {...args} {...toLab({ value: 'Some value...' })} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Input {...toDs(args)} value='Some value...' />
    </div>
  </VStack>
);

export const WithError: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Input {...args} {...toLab({ error: true })} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Input {...toDs(args)} error />
    </div>
  </VStack>
);
