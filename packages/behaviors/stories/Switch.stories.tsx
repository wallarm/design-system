import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { type ChangeDetails, createSwitchController } from '@wallarm-org/behaviors';
import {
  SwitchControl,
  SwitchDescription,
  SwitchInput,
  SwitchLabel,
  SwitchRoot,
  SwitchThumb,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors/Primitives/Switch',
  component: SwitchRoot,
} satisfies Meta<typeof SwitchRoot>;

export default meta;

/** Click Email notifications, or focus it with Tab and press Space: it turns on. A click on the description toggles it too. */
export const Basic: StoryFn<typeof meta> = () => (
  <SwitchRoot data-testid='switch'>
    <SwitchControl>
      <SwitchThumb />
    </SwitchControl>
    <SwitchLabel>Email notifications</SwitchLabel>
    <SwitchDescription>Receive email about important updates.</SwitchDescription>
    <SwitchInput />
  </SwitchRoot>
);

/** Starts off and Starts on keep their own state. Click Controlled: the value below becomes true, because the story stores what `onCheckedChange` sends. */
export const Checked: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState(false);
  const handleCheckedChange = (next: boolean) => setChecked(next);
  return (
    <div>
      <SwitchRoot defaultChecked={false} data-testid='switch-off'>
        <SwitchControl>
          <SwitchThumb />
        </SwitchControl>
        <SwitchLabel>Starts off (uncontrolled)</SwitchLabel>
        <SwitchInput />
      </SwitchRoot>
      <SwitchRoot defaultChecked data-testid='switch-on'>
        <SwitchControl>
          <SwitchThumb />
        </SwitchControl>
        <SwitchLabel>Starts on (uncontrolled)</SwitchLabel>
        <SwitchInput />
      </SwitchRoot>
      <SwitchRoot
        checked={checked}
        onCheckedChange={handleCheckedChange}
        data-testid='switch-controlled'
      >
        <SwitchControl>
          <SwitchThumb />
        </SwitchControl>
        <SwitchLabel>Controlled</SwitchLabel>
        <SwitchInput />
      </SwitchRoot>
      <output data-testid='checked'>{String(checked)}</output>
    </div>
  );
};

/** Click either switch or press Tab: nothing happens. The inputs are natively disabled, so Tab skips them, and each keeps showing its state. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div>
    {[false, true].map(checked => (
      <SwitchRoot
        key={String(checked)}
        disabled
        defaultChecked={checked}
        data-testid={`switch-disabled-${checked}`}
      >
        <SwitchControl>
          <SwitchThumb />
        </SwitchControl>
        <SwitchLabel>Disabled, {checked ? 'on' : 'off'}</SwitchLabel>
        <SwitchInput />
      </SwitchRoot>
    ))}
  </div>
);

/** Click Locked or press Space on it: it stays on, and focus stays on it. Backups is invalid: its track has the error ring, and its input is `aria-invalid`. */
export const ReadOnlyAndInvalid: StoryFn<typeof meta> = () => (
  <div>
    <SwitchRoot readOnly defaultChecked data-testid='switch-readonly'>
      <SwitchControl>
        <SwitchThumb />
      </SwitchControl>
      <SwitchLabel>Locked (read-only)</SwitchLabel>
      <SwitchInput />
    </SwitchRoot>
    <SwitchRoot invalid data-testid='switch-invalid'>
      <SwitchControl>
        <SwitchThumb />
      </SwitchControl>
      <SwitchLabel>Backups</SwitchLabel>
      <SwitchDescription>Turn backups on to keep this plan.</SwitchDescription>
      <SwitchInput />
    </SwitchRoot>
  </div>
);

/** Click Auto-update: the status below says saving for two seconds, and presses meanwhile are canceled with `details.cancel()`, so the switch keeps its state. */
export const CancelAChange: StoryFn<typeof meta> = () => {
  const [saving, setSaving] = useState(false);
  const handleCheckedChange = (_next: boolean, details: ChangeDetails) => {
    if (saving) {
      details.cancel();
      return;
    }
    setSaving(true);
    setTimeout(() => setSaving(false), 2000);
  };
  return (
    <div>
      <SwitchRoot onCheckedChange={handleCheckedChange} data-testid='switch-cancel'>
        <SwitchControl>
          <SwitchThumb />
        </SwitchControl>
        <SwitchLabel>Auto-update</SwitchLabel>
        <SwitchInput />
      </SwitchRoot>
      <output data-testid='status'>{saving ? 'Saving…' : 'Saved'}</output>
    </div>
  );
};

/** Press Submit: the form sends bluetooth=enabled. Turn on Wi-Fi and submit again: wifi=on comes first. Turn Bluetooth off, then press Reset: it is on again. Submitting with Airplane mode off is blocked: it is `required`. */
export const FormValue: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      [...new FormData(event.currentTarget)].map(([name, value]) => `${name}=${value}`).join('&'),
    );
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit}>
      <SwitchRoot name='wifi' data-testid='switch-wifi'>
        <SwitchControl>
          <SwitchThumb />
        </SwitchControl>
        <SwitchLabel>Wi-Fi</SwitchLabel>
        <SwitchInput />
      </SwitchRoot>
      <SwitchRoot name='bluetooth' value='enabled' defaultChecked data-testid='switch-bluetooth'>
        <SwitchControl>
          <SwitchThumb />
        </SwitchControl>
        <SwitchLabel>Bluetooth</SwitchLabel>
        <SwitchDescription>
          Sent as bluetooth=enabled while on; Reset brings the default back.
        </SwitchDescription>
        <SwitchInput />
      </SwitchRoot>
      <SwitchRoot name='airplane' required defaultChecked data-testid='switch-airplane'>
        <SwitchControl>
          <SwitchThumb />
        </SwitchControl>
        <SwitchLabel>Airplane mode (required)</SwitchLabel>
        <SwitchInput />
      </SwitchRoot>
      <div>
        <button type='submit' data-testid='submit'>
          Submit
        </button>
        <button type='reset' data-testid='reset'>
          Reset
        </button>
      </div>
      <output data-testid='submitted'>{submitted || 'Not submitted'}</output>
    </form>
  );
};

const darkMode = createSwitchController();

const toggleDarkMode = () => darkMode.toggle();
const focusDarkMode = () => darkMode.focus();

/** A controller drives the switch from outside, with the reason `imperative`: Toggle flips it, Focus moves the keyboard focus to it. */
export const Controller: StoryFn<typeof meta> = () => (
  <div data-testid='switch-controller'>
    <SwitchRoot controller={darkMode}>
      <SwitchControl>
        <SwitchThumb />
      </SwitchControl>
      <SwitchLabel>Dark mode</SwitchLabel>
      <SwitchInput />
    </SwitchRoot>
    <div>
      <button type='button' onClick={toggleDarkMode}>
        Toggle
      </button>
      <button type='button' onClick={focusDarkMode}>
        Focus
      </button>
    </div>
  </div>
);
