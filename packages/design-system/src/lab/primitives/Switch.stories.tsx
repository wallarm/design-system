import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  SwitchControl,
  SwitchDescription,
  SwitchInput,
  SwitchLabel,
  SwitchRoot,
  SwitchThumb,
} from '@wallarm-org/behaviors/react';
import { buttonBaseRecipe, buttonRecipe, cn } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Switch',
  component: SwitchRoot,
} satisfies Meta<typeof SwitchRoot>;

export default meta;

// The DS Switch look. There is no switch recipe yet: the classes are the DS Switch's own
// (components/Switch), on the behaviors data-slots. The control writes the same `data-state`,
// `data-hover`, `data-active` and `data-focus-visible` as the DS track.
const root = cn(
  'items-center gap-x-8 font-sans',
  'not-has-[[data-slot=switch-description]]:flex',
  'has-[[data-slot=switch-description]]:grid has-[[data-slot=switch-description]]:grid-cols-[40px_auto]',
  'not-data-disabled:cursor-pointer data-disabled:cursor-not-allowed data-disabled:opacity-50',
);
const control = cn(
  'relative my-2 flex h-20 w-34 items-center self-start overflow-hidden rounded-8 overlay transition-all',
  'bg-component-switcher-bg data-[state=checked]:bg-bg-fill-brand',
  'data-hover:not-data-active:data-[state=unchecked]:overlay-states-primary-hover',
  'data-active:data-[state=unchecked]:overlay-states-primary-pressed',
  'data-hover:not-data-active:data-[state=checked]:overlay-states-on-fill-hover',
  'data-active:data-[state=checked]:overlay-states-on-fill-pressed',
  'data-focus-visible:ring-3 data-focus-visible:ring-focus-primary',
  'data-focus-visible:data-[state=checked]:ring-focus-brand',
);
const thumb = cn(
  'relative z-[9] h-12 w-16 translate-x-4 rounded-4 bg-icon-primary-alt shadow-sm transition-all',
  'data-[state=checked]:translate-x-14 rtl:-translate-x-4 rtl:data-[state=checked]:-translate-x-14',
);
const label = 'flex items-center gap-4 text-sm font-normal text-text-primary';
const description = 'col-start-2 text-sm font-normal text-text-secondary';
const stack = 'flex flex-col gap-8';
const submitButton = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const resetButton = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const note = 'text-sm text-text-secondary';

/** Click Email notifications, or focus it with Tab and press Space: it turns on. A click on the description toggles it too. */
export const Basic: StoryFn<typeof meta> = () => (
  <SwitchRoot data-testid='switch' className={root}>
    <SwitchControl className={control}>
      <SwitchThumb className={thumb} />
    </SwitchControl>
    <SwitchLabel className={label}>Email notifications</SwitchLabel>
    <SwitchDescription className={description}>
      Receive email about important updates.
    </SwitchDescription>
    <SwitchInput className='sr-only' />
  </SwitchRoot>
);

/** Starts off and Starts on keep their own state. Click Controlled: the value below becomes true, because the story stores what `onCheckedChange` sends. */
export const Checked: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState(false);
  const handleCheckedChange = (next: boolean) => setChecked(next);
  return (
    <div className={stack}>
      <SwitchRoot defaultChecked={false} data-testid='switch-off' className={root}>
        <SwitchControl className={control}>
          <SwitchThumb className={thumb} />
        </SwitchControl>
        <SwitchLabel className={label}>Starts off (uncontrolled)</SwitchLabel>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
      <SwitchRoot defaultChecked data-testid='switch-on' className={root}>
        <SwitchControl className={control}>
          <SwitchThumb className={thumb} />
        </SwitchControl>
        <SwitchLabel className={label}>Starts on (uncontrolled)</SwitchLabel>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
      <SwitchRoot
        checked={checked}
        onCheckedChange={handleCheckedChange}
        data-testid='switch-controlled'
        className={root}
      >
        <SwitchControl className={control}>
          <SwitchThumb className={thumb} />
        </SwitchControl>
        <SwitchLabel className={label}>Controlled</SwitchLabel>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
      <output data-testid='checked' className={note}>
        {String(checked)}
      </output>
    </div>
  );
};

/** Click either switch or press Tab: nothing happens. The inputs are natively disabled, so Tab skips them, and each keeps showing its state. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div className={stack}>
    {[false, true].map(checked => (
      <SwitchRoot
        key={String(checked)}
        disabled
        defaultChecked={checked}
        data-testid={`switch-disabled-${checked}`}
        className={root}
      >
        <SwitchControl className={control}>
          <SwitchThumb className={thumb} />
        </SwitchControl>
        <SwitchLabel className={label}>Disabled, {checked ? 'on' : 'off'}</SwitchLabel>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
    ))}
  </div>
);

/** Press Submit: the form sends bluetooth=enabled. Turn on Wi-Fi and submit again: wifi=on comes first. Turn Bluetooth off, then press Reset: it is on again. */
export const FormValue: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      [...new FormData(event.currentTarget)].map(([name, value]) => `${name}=${value}`).join('&'),
    );
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit} className='flex w-320 flex-col gap-12'>
      <SwitchRoot name='wifi' data-testid='switch-wifi' className={root}>
        <SwitchControl className={control}>
          <SwitchThumb className={thumb} />
        </SwitchControl>
        <SwitchLabel className={label}>Wi-Fi</SwitchLabel>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
      <SwitchRoot
        name='bluetooth'
        value='enabled'
        defaultChecked
        data-testid='switch-bluetooth'
        className={root}
      >
        <SwitchControl className={control}>
          <SwitchThumb className={thumb} />
        </SwitchControl>
        <SwitchLabel className={label}>Bluetooth</SwitchLabel>
        <SwitchDescription className={description}>
          Sent as bluetooth=enabled while on; Reset brings the default back.
        </SwitchDescription>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
      <div className='flex gap-8'>
        <button type='submit' data-testid='submit' className={submitButton}>
          Submit
        </button>
        <button type='reset' data-testid='reset' className={resetButton}>
          Reset
        </button>
      </div>
      <output data-testid='submitted' className={note}>
        {submitted || 'Not submitted'}
      </output>
    </form>
  );
};
