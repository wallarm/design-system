import { type ChangeEvent, type ComponentProps, type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  PasswordComplexity,
  type PasswordComplexityItem,
} from '../../../components/PasswordComplexity/PasswordComplexity';
import { passwordValidators } from '../../../components/PasswordComplexity/validators';
import { PasswordInput as DsPasswordInput } from '../../../components/PasswordInput/PasswordInput';
import * as DsPasswordInputStories from '../../../components/PasswordInput/PasswordInput.stories';
import { HStack, VStack } from '../../../components/Stack';
import { Field, FieldAction, FieldError, FieldIndicator, FieldLabel } from '../Field';
import { PasswordInput, type PasswordInputProps } from './index';

const DESCRIPTION = [
  'The lab PasswordInput (behaviors `passwordInput` primitive and the lab Tooltip) above, the DS `PasswordInput` story below, in the same state. `WithRequirements` keeps the DS `PasswordComplexity`.',
  'Kept from DS (R63): the toggle out of the Tab order (`tabIndex={-1}`) and its label that changes, `Show password` / `Hide password`, so `pressedState={false}` drops `aria-pressed`; its tooltip opens after the pointer rests 400 ms. From the primitive: a click on the toggle keeps focus and the caret in the field, the password hides again on submit, reset and page hide, and the field asks for `current-password` with spellcheck off.',
  'In a lab Field the input reads the Field as the lab Input does, and the toggle takes the Field’s `disabled`. In `WithError`, as in the DS story, `invalid` (DS `error`) is on the input and the Field is not `invalid`, so `FieldError` is not referenced by the input.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/PasswordInput',
  component: PasswordInput,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof PasswordInput>;

export default meta;

type Story = StoryFn<PasswordInputProps>;

type DsArgs = ComponentProps<typeof DsPasswordInput>;
// The lab args for the DS half: `invalid` → `error`.
const toDs = ({ invalid, ...rest }: PasswordInputProps): DsArgs => ({
  ...rest,
  ...(invalid === undefined ? {} : { error: invalid }),
});
// The DS StoryObj stories' args in the lab API: `error` → `invalid`.
const toLab = ({ error, ...rest }: DsArgs = {}): PasswordInputProps => ({
  ...(rest as PasswordInputProps),
  ...(error == null ? {} : { invalid: error }),
});

// The DS StoryFn stories, rendered as components next to the lab version.
const DsStories = DsPasswordInputStories as unknown as Record<
  'WithField' | 'WithError' | 'WithRequirements' | 'Sizes',
  FC<DsArgs>
>;
// The DS StoryObj stories' args.
const { Basic: DsBasic, Disabled: DsDisabled } = DsPasswordInputStories;

const label = 'text-xs text-text-secondary mb-8';

const requirements = (password: string, confirmPassword: string): PasswordComplexityItem[] => [
  { id: 'length', label: 'At least 8 characters', met: passwordValidators.minLength(8)(password) },
  {
    id: 'uppercase',
    label: 'One uppercase letter (A–Z)',
    met: passwordValidators.hasUppercase(password),
  },
  {
    id: 'lowercase',
    label: 'One lowercase letter (a–z)',
    met: passwordValidators.hasLowercase(password),
  },
  { id: 'number', label: 'One number (0–9)', met: passwordValidators.hasNumber(password) },
  { id: 'symbol', label: 'One symbol (e.g. ! ? @ #)', met: passwordValidators.hasSymbol(password) },
  {
    id: 'match',
    label: 'Both passwords match',
    met: passwordValidators.passwordsMatch(password, confirmPassword),
  },
];

export const Basic: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <PasswordInput {...args} {...toLab(DsBasic.args)} data-testid='password' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsPasswordInput {...toDs(args)} {...DsBasic.args} />
    </div>
  </VStack>
);

export const WithField: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Field required data-testid='field'>
        <FieldLabel>
          Password
          <FieldIndicator />
          <FieldAction color='muted'>Forgot password?</FieldAction>
        </FieldLabel>
        <PasswordInput placeholder='Enter' />
      </Field>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.WithField />
    </div>
  </VStack>
);

export const WithError: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Field required data-testid='field'>
        <FieldLabel>
          Password
          <FieldIndicator />
        </FieldLabel>
        <PasswordInput placeholder='Enter' invalid />
        <FieldError>Password is incorrect</FieldError>
      </Field>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.WithError />
    </div>
  </VStack>
);

export const WithRequirements: Story = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>) =>
    setPassword(event.target.value);
  const handleConfirmChange = (event: ChangeEvent<HTMLInputElement>) =>
    setConfirmPassword(event.target.value);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={16} className='w-[320px]'>
          <Field data-testid='new'>
            <FieldLabel>New password</FieldLabel>
            <PasswordInput
              placeholder='New password...'
              value={password}
              onChange={handlePasswordChange}
            />
          </Field>

          <VStack gap={6}>
            <Field data-testid='confirm'>
              <FieldLabel>Confirm password</FieldLabel>
              <PasswordInput
                placeholder='Confirm password...'
                value={confirmPassword}
                onChange={handleConfirmChange}
              />
            </Field>
            <PasswordComplexity items={requirements(password, confirmPassword)} />
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DsStories.WithRequirements />
      </div>
    </VStack>
  );
};

export const Disabled: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <PasswordInput {...args} {...toLab(DsDisabled.args)} data-testid='password' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsPasswordInput {...toDs(args)} {...DsDisabled.args} />
    </div>
  </VStack>
);

export const Sizes: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={16} align='start'>
        <PasswordInput placeholder='Default' size='default' />
        <PasswordInput placeholder='Medium' size='medium' />
        <PasswordInput placeholder='Small' size='small' />
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.Sizes />
    </div>
  </VStack>
);
