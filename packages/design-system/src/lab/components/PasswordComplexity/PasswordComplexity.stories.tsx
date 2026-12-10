import { type ChangeEvent, type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/PasswordComplexity/PasswordComplexity.stories';
import { VStack } from '../../../components/Stack';
import { Input } from '../Input';
import { PasswordComplexity, type PasswordComplexityItem, passwordValidators } from './index';

const DESCRIPTION = [
  'The lab PasswordComplexity above, the DS `PasswordComplexity` story below.',
  'The component and `passwordValidators` are the DS files, re-exported: the same list of rules, a struck-through label and a green check once a rule is met.',
  '`Interactive` types into the lab `Input`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/PasswordComplexity',
  component: PasswordComplexity,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof PasswordComplexity>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

const defaultItems: PasswordComplexityItem[] = [
  { id: 'length', label: 'At least 8 characters', met: false },
  { id: 'uppercase', label: 'Contains an uppercase letter', met: false },
  { id: 'lowercase', label: 'Contains a lowercase letter', met: false },
  { id: 'number', label: 'Contains a number', met: false },
  { id: 'symbol', label: 'Contains a special character', met: false },
];

/** Every rule still outstanding: a muted dot and full-strength type. */
export const AllUnmet: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <PasswordComplexity items={defaultItems} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.AllUnmet />
    </div>
  </VStack>
);

/** Everything satisfied: green checks, labels struck through. */
export const AllMet: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <PasswordComplexity items={defaultItems.map(item => ({ ...item, met: true }))} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.AllMet />
    </div>
  </VStack>
);

/** Three rules met, two not. */
export const PartiallyMet: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <PasswordComplexity
        items={[
          { id: 'length', label: 'At least 8 characters', met: true },
          { id: 'uppercase', label: 'Contains an uppercase letter', met: true },
          { id: 'lowercase', label: 'Contains a lowercase letter', met: true },
          { id: 'number', label: 'Contains a number', met: false },
          { id: 'symbol', label: 'Contains a special character', met: false },
        ]}
      />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.PartiallyMet />
    </div>
  </VStack>
);

/** Two lab Inputs wired to `passwordValidators`, recomputed on every keystroke. */
export const Interactive: StoryFn<typeof meta> = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const items: PasswordComplexityItem[] = [
    {
      id: 'length',
      label: 'At least 8 characters',
      met: passwordValidators.minLength(8)(password),
    },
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
    {
      id: 'symbol',
      label: 'One symbol (e.g. ! ? @ #)',
      met: passwordValidators.hasSymbol(password),
    },
    {
      id: 'match',
      label: 'Both passwords match',
      met: passwordValidators.passwordsMatch(password, confirmPassword),
    },
  ];

  const handlePasswordChange = (e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value);
  const handleConfirmChange = (e: ChangeEvent<HTMLInputElement>) =>
    setConfirmPassword(e.target.value);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='flex flex-col gap-16 w-[320px]'>
          <Input
            type='password'
            placeholder='New password...'
            value={password}
            onChange={handlePasswordChange}
            data-testid='password'
          />
          <Input
            type='password'
            placeholder='Confirm password...'
            value={confirmPassword}
            onChange={handleConfirmChange}
            data-testid='confirm-password'
          />
          <PasswordComplexity items={items} data-testid='password-complexity' />
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Interactive />
      </div>
    </VStack>
  );
};
