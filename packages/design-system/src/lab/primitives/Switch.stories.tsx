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

const meta = {
  title: 'Behaviors Lab/Primitives/Switch',
  component: SwitchRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled Switch primitive on the behaviors kernel (APG `switch`): a native `input type="checkbox" role="switch"` inside a `label`, so a click anywhere on the label and Space toggle it, and forms get `name=value` while it is on. `checked` is `true` or `false`. The track (`SwitchControl`, `aria-hidden`) carries `data-state`, `data-hover`, `data-active` and `data-focus-visible`; the thumb carries `data-state`. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof SwitchRoot>;

export default meta;

const rootClass = 'flex items-center gap-8 data-disabled:opacity-50';
const trackClass =
  'flex items-center w-34 h-20 rounded-8 bg-component-switcher-bg data-[state=checked]:bg-bg-fill-brand data-hover:ring-1 data-hover:ring-border-brand data-focus-visible:ring-3 data-focus-visible:ring-focus-primary';
const thumbClass =
  'w-16 h-12 rounded-4 bg-icon-primary-alt translate-x-4 transition-transform data-[state=checked]:translate-x-14';

export const Checked: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState(false);
  const handleCheckedChange = (next: boolean) => setChecked(next);
  return (
    <div className='flex flex-col gap-8'>
      <SwitchRoot defaultChecked={false} data-testid='switch-off' className={rootClass}>
        <SwitchControl className={trackClass}>
          <SwitchThumb className={thumbClass} />
        </SwitchControl>
        <SwitchLabel>Starts off (uncontrolled)</SwitchLabel>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
      <SwitchRoot defaultChecked data-testid='switch-on' className={rootClass}>
        <SwitchControl className={trackClass}>
          <SwitchThumb className={thumbClass} />
        </SwitchControl>
        <SwitchLabel>Starts on (uncontrolled)</SwitchLabel>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
      <SwitchRoot
        checked={checked}
        onCheckedChange={handleCheckedChange}
        data-testid='switch-controlled'
        className={rootClass}
      >
        <SwitchControl className={trackClass}>
          <SwitchThumb className={thumbClass} />
        </SwitchControl>
        <SwitchLabel>Controlled</SwitchLabel>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
      <output data-testid='checked'>{String(checked)}</output>
    </div>
  );
};

export const Disabled: StoryFn<typeof meta> = () => (
  <div className='flex flex-col gap-8'>
    {[false, true].map(checked => (
      <SwitchRoot
        key={String(checked)}
        disabled
        defaultChecked={checked}
        data-testid={`switch-disabled-${checked}`}
        className={rootClass}
      >
        <SwitchControl className={trackClass}>
          <SwitchThumb className={thumbClass} />
        </SwitchControl>
        <SwitchLabel>Disabled, {checked ? 'on' : 'off'}</SwitchLabel>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
    ))}
  </div>
);

export const FormValue: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      [...new FormData(event.currentTarget)].map(([name, value]) => `${name}=${value}`).join('&'),
    );
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit} className='flex flex-col gap-8 w-320'>
      <SwitchRoot name='wifi' data-testid='switch-wifi' className={rootClass}>
        <SwitchControl className={trackClass}>
          <SwitchThumb className={thumbClass} />
        </SwitchControl>
        <SwitchLabel>Wi-Fi</SwitchLabel>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
      <SwitchRoot
        name='bluetooth'
        value='enabled'
        defaultChecked
        data-testid='switch-bluetooth'
        className={rootClass}
      >
        <SwitchControl className={trackClass}>
          <SwitchThumb className={thumbClass} />
        </SwitchControl>
        <SwitchLabel>Bluetooth</SwitchLabel>
        <SwitchDescription className='text-text-secondary'>
          Sent as bluetooth=enabled while on; Reset brings the default back.
        </SwitchDescription>
        <SwitchInput className='sr-only' />
      </SwitchRoot>
      <div className='flex gap-8'>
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
