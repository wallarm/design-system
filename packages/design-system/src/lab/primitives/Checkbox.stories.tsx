import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { CheckedState } from '@wallarm-org/behaviors';
import {
  CheckboxControl,
  CheckboxDescription,
  CheckboxGroupRoot,
  CheckboxInput,
  CheckboxLabel,
  CheckboxRoot,
} from '@wallarm-org/behaviors/react';
import { Check, Minus } from '../../icons';
import { buttonBaseRecipe, buttonRecipe, checkboxClasses, cn } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Checkbox',
  component: CheckboxRoot,
} satisfies Meta<typeof CheckboxRoot>;

export default meta;

// The DS Checkbox look. `checkboxClasses` draws the box from the control's `data-state`; the box
// shows the icon that matches it. The root, label and description classes are the DS Checkbox's
// own (components/Checkbox), which have no recipe yet.
const root = cn(
  'items-center gap-x-8 font-sans',
  'not-has-[[data-slot=checkbox-description]]:flex',
  'has-[[data-slot=checkbox-description]]:grid has-[[data-slot=checkbox-description]]:grid-cols-[16px_auto]',
  'not-data-disabled:cursor-pointer data-disabled:cursor-not-allowed data-disabled:opacity-50',
);
const control = cn(checkboxClasses, 'group');
const checkIcon = 'group-not-data-[state=checked]:hidden';
const minusIcon = 'group-not-data-[state=indeterminate]:hidden';
const label = 'text-sm font-normal text-text-primary';
const description = 'col-start-2 text-sm font-normal text-text-secondary';
const groupClass = 'flex flex-col gap-8';
const submitButton = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const resetButton = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const note = 'text-sm text-text-secondary';

const FRAMEWORKS = ['react', 'solid', 'vue', 'svelte'];

/** Click Starts false, or focus it and press Space: it checks. Starts indeterminate shows a dash, and one press checks it. */
export const TriState: StoryFn<typeof meta> = () => (
  <div className={groupClass}>
    {([false, true, 'indeterminate'] as CheckedState[]).map(checked => (
      <CheckboxRoot
        key={String(checked)}
        defaultChecked={checked}
        data-testid={`checkbox-${checked}`}
        className={root}
      >
        <CheckboxControl className={control}>
          <Check className={checkIcon} />
          <Minus className={minusIcon} />
        </CheckboxControl>
        <CheckboxLabel className={label}>Starts {String(checked)}</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
    ))}
  </div>
);

/** Click any of them or press Tab: nothing happens. The inputs are natively disabled, so Tab skips them. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div className={groupClass}>
    {([false, true, 'indeterminate'] as CheckedState[]).map(checked => (
      <CheckboxRoot
        key={String(checked)}
        disabled
        defaultChecked={checked}
        data-testid={`checkbox-disabled-${checked}`}
        className={root}
      >
        <CheckboxControl className={control}>
          <Check className={checkIcon} />
          <Minus className={minusIcon} />
        </CheckboxControl>
        <CheckboxLabel className={label}>Disabled, {String(checked)}</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
    ))}
  </div>
);

/** Press Submit: the browser stops it until the terms are checked. Check them and submit: the form sends tos=on&news=weekly. Uncheck Weekly news, then press Reset: it is checked again. */
export const RequiredInAForm: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      [...new FormData(event.currentTarget)].map(([name, value]) => `${name}=${value}`).join('&'),
    );
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit} className='flex w-320 flex-col gap-12'>
      <CheckboxRoot name='tos' required data-testid='checkbox-tos' className={root}>
        <CheckboxControl className={control}>
          <Check className={checkIcon} />
          <Minus className={minusIcon} />
        </CheckboxControl>
        <CheckboxLabel className={label}>Accept the terms (required)</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
      <CheckboxRoot
        name='news'
        value='weekly'
        defaultChecked
        data-testid='checkbox-news'
        className={root}
      >
        <CheckboxControl className={control}>
          <Check className={checkIcon} />
          <Minus className={minusIcon} />
        </CheckboxControl>
        <CheckboxLabel className={label}>Weekly news</CheckboxLabel>
        <CheckboxDescription className={description}>
          Sent as news=weekly while checked; Reset brings the default back.
        </CheckboxDescription>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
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

/** Click React: the value below becomes ["vue","react"], in the order of the presses. Svelte is disabled and keeps its state. */
export const Group: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['vue']);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <div className={groupClass}>
      <CheckboxGroupRoot
        aria-label='Frameworks'
        name='framework'
        value={value}
        onValueChange={handleValueChange}
        data-testid='checkbox-group'
        className={groupClass}
      >
        {FRAMEWORKS.map(framework => (
          <CheckboxRoot
            key={framework}
            value={framework}
            disabled={framework === 'svelte'}
            className={root}
          >
            <CheckboxControl className={control}>
              <Check className={checkIcon} />
              <Minus className={minusIcon} />
            </CheckboxControl>
            <CheckboxLabel className={cn(label, 'capitalize')}>{framework}</CheckboxLabel>
            <CheckboxInput className='sr-only' />
          </CheckboxRoot>
        ))}
      </CheckboxGroupRoot>
      <output data-testid='value' className={note}>
        {JSON.stringify(value)}
      </output>
    </div>
  );
};

/** All frameworks starts with a dash, as only Vue is checked. Click it: every enabled framework checks, and Svelte (disabled, unchecked) keeps it a dash. Click it again: all clear. Its input names the four in `aria-controls`. */
export const SelectAll: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['vue']);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <div className={groupClass}>
      <CheckboxGroupRoot
        aria-label='Frameworks'
        value={value}
        onValueChange={handleValueChange}
        data-testid='checkbox-group'
        className={groupClass}
      >
        <CheckboxRoot parent data-testid='checkbox-all' className={root}>
          <CheckboxControl className={control}>
            <Check className={checkIcon} />
            <Minus className={minusIcon} />
          </CheckboxControl>
          <CheckboxLabel className={label}>All frameworks</CheckboxLabel>
          <CheckboxInput className='sr-only' />
        </CheckboxRoot>
        {FRAMEWORKS.map(framework => (
          <CheckboxRoot
            key={framework}
            value={framework}
            disabled={framework === 'svelte'}
            className={cn(root, 'ps-24')}
          >
            <CheckboxControl className={control}>
              <Check className={checkIcon} />
              <Minus className={minusIcon} />
            </CheckboxControl>
            <CheckboxLabel className={cn(label, 'capitalize')}>{framework}</CheckboxLabel>
            <CheckboxInput className='sr-only' />
          </CheckboxRoot>
        ))}
      </CheckboxGroupRoot>
      <output data-testid='value' className={note}>
        {JSON.stringify(value)}
      </output>
    </div>
  );
};

/** `parentCounts='enabled'`, as the DS Selection's select all: Svelte is disabled, so React, Solid and Vue checked show All as checked. Disable every framework and All is disabled too. */
export const SelectAllEnabled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['react', 'solid', 'vue']);
  const [locked, setLocked] = useState(false);
  const handleValueChange = (next: string[]) => setValue(next);
  const handleLockClick = () => setLocked(!locked);
  return (
    <div className={groupClass}>
      <CheckboxGroupRoot
        aria-label='Frameworks'
        value={value}
        onValueChange={handleValueChange}
        parentCounts='enabled'
        data-testid='checkbox-group'
        className={groupClass}
      >
        <CheckboxRoot parent data-testid='checkbox-all' className={root}>
          <CheckboxControl className={control}>
            <Check className={checkIcon} />
            <Minus className={minusIcon} />
          </CheckboxControl>
          <CheckboxLabel className={label}>All frameworks</CheckboxLabel>
          <CheckboxInput className='sr-only' />
        </CheckboxRoot>
        {FRAMEWORKS.map(framework => (
          <CheckboxRoot
            key={framework}
            value={framework}
            disabled={locked || framework === 'svelte'}
            className={cn(root, 'ps-24')}
          >
            <CheckboxControl className={control}>
              <Check className={checkIcon} />
              <Minus className={minusIcon} />
            </CheckboxControl>
            <CheckboxLabel className={cn(label, 'capitalize')}>{framework}</CheckboxLabel>
            <CheckboxInput className='sr-only' />
          </CheckboxRoot>
        ))}
      </CheckboxGroupRoot>
      <button type='button' className={resetButton} onClick={handleLockClick} data-testid='lock'>
        {locked ? 'Enable' : 'Disable'} every framework
      </button>
    </div>
  );
};
