import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ChangeDetails,
  createPasswordInputController,
  type PasswordInputVisibleChangeReason,
} from '@wallarm-org/behaviors';
import {
  PasswordInputControl,
  PasswordInputRoot,
  PasswordInputToggle,
  usePasswordInputState,
} from '@wallarm-org/behaviors/react';
import { Eye, EyeOff } from './icons';

const meta = {
  title: 'Behaviors/Primitives/PasswordInput',
  component: PasswordInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof PasswordInputRoot>;

export default meta;

/** The Caps Lock hint, inside the root: `usePasswordInputState` reads `capsLock`. */
function CapsLockHint() {
  const capsLock = usePasswordInputState(state => state.capsLock);
  return capsLock ? <p role='status'>Caps Lock is on</p> : null;
}

/** Type a password, then press Show password: the text shows and focus stays in the field, with the caret where it was. With Caps Lock on, the field says so. The toggle swaps its eye on `data-visible`. */
export const Basic: StoryFn<typeof meta> = () => (
  <PasswordInputRoot data-testid='password-input' role='group' aria-label='Password'>
    <PasswordInputControl aria-label='Password' placeholder='Password' />
    <PasswordInputToggle aria-label='Show password'>
      <Eye />
      <EyeOff />
    </PasswordInputToggle>
    <CapsLockHint />
  </PasswordInputRoot>
);

/** Show the password, then press Sign in: the field turns back into a password field before the form submits. Reset does the same. */
export const HidesOnSubmit: StoryFn<typeof meta> = () => {
  const handleSubmit = (event: FormEvent) => event.preventDefault();
  return (
    <form onSubmit={handleSubmit} data-testid='sign-in'>
      <PasswordInputRoot
        data-testid='sign-in-password'
        name='password'
        defaultVisible
        defaultValue='hunter2'
      >
        <PasswordInputControl aria-label='Password' />
        <PasswordInputToggle aria-label='Show password'>
          <Eye />
          <EyeOff />
        </PasswordInputToggle>
      </PasswordInputRoot>
      <div>
        <button type='reset'>Reset</button>
        <button type='submit'>Sign in</button>
      </div>
    </form>
  );
};

/**
 * The page owns `visible`: the toggle's label changes with it (Show, then Hide), so
 * `pressedState={false}` drops `aria-pressed` and the state isn't announced twice. The line below
 * names the reason of the last change. A sign-up field asks for `new-password`.
 */
export const Controlled: StoryFn<typeof meta> = () => {
  const [visible, setVisible] = useState(false);
  const [reason, setReason] = useState<PasswordInputVisibleChangeReason | null>(null);

  const handleVisibleChange = (
    next: boolean,
    details: ChangeDetails<PasswordInputVisibleChangeReason>,
  ) => {
    setVisible(next);
    setReason(details.reason);
  };

  return (
    <>
      <PasswordInputRoot
        data-testid='password-controlled'
        visible={visible}
        onVisibleChange={handleVisibleChange}
        pressedState={false}
        autoComplete='new-password'
      >
        <PasswordInputControl aria-label='New password' placeholder='New password' />
        <PasswordInputToggle aria-label={visible ? 'Hide password' : 'Show password'}>
          <Eye />
          <EyeOff />
        </PasswordInputToggle>
      </PasswordInputRoot>
      <output data-testid='password-reason'>Last change: {reason ?? '—'}</output>
    </>
  );
};

const apiKey = createPasswordInputController();

/** Press Generate: the controller writes a key and shows it. Copy reads the value for the page, never for an agent. Hide hides it again. */
export const Controller: StoryFn<typeof meta> = () => {
  const [copied, setCopied] = useState('');

  const handleGenerate = () => {
    apiKey.setValue(`wk_${Math.random().toString(36).slice(2, 14)}`);
    apiKey.setVisible(true);
  };
  const handleCopy = () => setCopied(apiKey.getValue() ? 'Copied' : 'Nothing to copy');
  const handleHide = () => apiKey.setVisible(false);

  return (
    <>
      <PasswordInputRoot data-testid='api-key' controller={apiKey}>
        <PasswordInputControl aria-label='API key' placeholder='API key' />
        <PasswordInputToggle aria-label='Show API key'>
          <Eye />
          <EyeOff />
        </PasswordInputToggle>
      </PasswordInputRoot>
      <div>
        <button type='button' onClick={handleGenerate}>
          Generate
        </button>
        <button type='button' onClick={handleCopy}>
          Copy
        </button>
        <button type='button' onClick={handleHide}>
          Hide
        </button>
      </div>
      <output data-testid='api-key-copied'>{copied}</output>
    </>
  );
};

/** Disabled leaves the tab order, toggle included. Read-only keeps the field focusable and the toggle working, but takes no typing. */
export const States: StoryFn<typeof meta> = () => (
  <>
    <PasswordInputRoot data-testid='password-disabled' disabled defaultValue='hunter2'>
      <PasswordInputControl aria-label='Disabled password' />
      <PasswordInputToggle aria-label='Show disabled password'>
        <Eye />
        <EyeOff />
      </PasswordInputToggle>
    </PasswordInputRoot>
    <PasswordInputRoot data-testid='password-readonly' readOnly defaultValue='hunter2'>
      <PasswordInputControl aria-label='Read-only password' />
      <PasswordInputToggle aria-label='Show read-only password'>
        <Eye />
        <EyeOff />
      </PasswordInputToggle>
    </PasswordInputRoot>
  </>
);
