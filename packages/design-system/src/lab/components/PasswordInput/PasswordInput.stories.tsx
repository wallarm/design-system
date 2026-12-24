import { type ChangeEvent, type ComponentProps, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import * as DSField from '../../../components/Field';
import {
  PasswordComplexity,
  type PasswordComplexityItem,
} from '../../../components/PasswordComplexity/PasswordComplexity';
import { passwordValidators } from '../../../components/PasswordComplexity/validators';
import { HStack, VStack } from '../../../components/Stack';
import * as DS from '../../../index';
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

type DsArgs = ComponentProps<typeof DS.PasswordInput>;
// The lab args for the DS half: `invalid` → `error`.
const toDs = ({ invalid, ...rest }: PasswordInputProps): DsArgs => ({
  ...rest,
  ...(invalid === undefined ? {} : { error: invalid }),
});
// The DS StoryObj stories' args in the lab API: `error` → `invalid`; a `null` size (CVA's) is none.
const toLab = ({ error, size, ...rest }: DsArgs = {}): PasswordInputProps => ({
  ...rest,
  ...(size == null ? {} : { size }),
  ...(error == null ? {} : { invalid: error }),
});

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
      <PasswordInput {...args} {...toLab({ placeholder: 'Enter' })} data-testid='password' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.PasswordInput {...toDs(args)} placeholder='Enter' />
    </div>
  </VStack>
);

export const WithField: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithField (from components/PasswordInput/PasswordInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Field required>
        <DS.FieldLabel>
          Password
          <DSField.FieldIndicator />
          <DSField.FieldAction type='muted'>Forgot password?</DSField.FieldAction>
        </DS.FieldLabel>
        <DS.PasswordInput placeholder='Enter' />
      </DS.Field>
    </div>
  </DS.VStack>
);

export const WithError: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithError (from components/PasswordInput/PasswordInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Field required>
        <DS.FieldLabel>
          Password
          <DSField.FieldIndicator />
        </DS.FieldLabel>
        <DS.PasswordInput placeholder='Enter' error />
        <DS.FieldError>Password is incorrect</DS.FieldError>
      </DS.Field>
    </div>
  </DS.VStack>
);

export const WithRequirements: Story = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>) =>
    setPassword(event.target.value);
  const handleConfirmChange = (event: ChangeEvent<HTMLInputElement>) =>
    setConfirmPassword(event.target.value);
  // DS: WithRequirements (from components/PasswordInput/PasswordInput.stories.tsx)
  const [dsPassword, setDsPassword] = useState('');
  const [dsConfirmPassword, setDsConfirmPassword] = useState('');
  const items: DS.PasswordComplexityItem[] = [
    {
      id: 'length',
      label: 'At least 8 characters',
      met: DS.passwordValidators.minLength(8)(dsPassword),
    },
    {
      id: 'uppercase',
      label: 'One uppercase letter (A\u2013Z)',
      met: DS.passwordValidators.hasUppercase(dsPassword),
    },
    {
      id: 'lowercase',
      label: 'One lowercase letter (a\u2013z)',
      met: DS.passwordValidators.hasLowercase(dsPassword),
    },
    {
      id: 'number',
      label: 'One number (0\u20139)',
      met: DS.passwordValidators.hasNumber(dsPassword),
    },
    {
      id: 'symbol',
      label: 'One symbol (e.g. ! ? @ #)',
      met: DS.passwordValidators.hasSymbol(dsPassword),
    },
    {
      id: 'match',
      label: 'Both passwords match',
      met: DS.passwordValidators.passwordsMatch(dsPassword, dsConfirmPassword),
    },
  ];

  return (
    <DS.VStack gap={32}>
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
        <DS.VStack gap={16} className='w-[320px]'>
          <DS.Field>
            <DS.FieldLabel>New password</DS.FieldLabel>
            <DS.PasswordInput
              placeholder='New password...'
              value={dsPassword}
              onChange={e => setDsPassword(e.target.value)}
            />
          </DS.Field>
          <DS.VStack gap={6}>
            <DS.Field>
              <DS.FieldLabel>Confirm password</DS.FieldLabel>
              <DS.PasswordInput
                placeholder='Confirm password...'
                value={dsConfirmPassword}
                onChange={e => setDsConfirmPassword(e.target.value)}
              />
            </DS.Field>
            <DS.PasswordComplexity items={items} />
          </DS.VStack>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

export const Disabled: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <PasswordInput
        {...args}
        {...toLab({ placeholder: 'Enter', disabled: true })}
        data-testid='password'
      />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.PasswordInput {...toDs(args)} placeholder='Enter' disabled />
    </div>
  </VStack>
);

export const Sizes: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={16} align='start'>
        <PasswordInput placeholder='Default' size='default' />
        <PasswordInput placeholder='Medium' size='medium' />
        <PasswordInput placeholder='Small' size='small' />
      </HStack>
    </div>
    {/* DS: Sizes (from components/PasswordInput/PasswordInput.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={16} align='start'>
        <DS.PasswordInput placeholder='Default' size='default' />
        <DS.PasswordInput placeholder='Medium' size='medium' />
        <DS.PasswordInput placeholder='Small' size='small' />
      </DS.HStack>
    </div>
  </DS.VStack>
);
