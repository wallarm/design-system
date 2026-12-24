import { type SubmitEvent, useState } from 'react';

import {
  type ChangeDetails,
  type CheckedState,
  createCheckboxController,
  createCheckboxGroupController,
} from '@wallarm-org/behaviors';
import {
  CheckboxControl,
  CheckboxDescription,
  CheckboxGroupInput,
  CheckboxGroupRoot,
  CheckboxIndicator,
  CheckboxInput,
  CheckboxLabel,
  CheckboxRoot,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, Minus } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Checkbox',
  component: CheckboxRoot,
} satisfies Meta<typeof CheckboxRoot>;

export default meta;

const FRAMEWORKS = ['React', 'Solid', 'Vue', 'Svelte'];

const formEntries = (form: HTMLFormElement) =>
  [...new FormData(form)]
    .map(([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`)
    .join('&');

/** Click Starts false, or focus it and press Space: it checks. Starts indeterminate shows a dash, and one press checks it. */
export const TriState: StoryFn<typeof meta> = () => (
  <>
    {([false, true, 'indeterminate'] satisfies CheckedState[]).map(checked => (
      <CheckboxRoot
        key={String(checked)}
        defaultChecked={checked}
        data-testid={`checkbox-${checked}`}
      >
        <CheckboxControl>
          <CheckboxIndicator>
            <Check />
          </CheckboxIndicator>
          <CheckboxIndicator indeterminate>
            <Minus />
          </CheckboxIndicator>
        </CheckboxControl>
        <CheckboxLabel>Starts {String(checked)}</CheckboxLabel>
        <CheckboxInput />
      </CheckboxRoot>
    ))}
  </>
);

/** Click any of them or press Tab: nothing happens. The inputs are natively disabled, so Tab skips them. */
export const Disabled: StoryFn<typeof meta> = () => (
  <>
    {([false, true, 'indeterminate'] satisfies CheckedState[]).map(checked => (
      <CheckboxRoot
        key={String(checked)}
        disabled
        defaultChecked={checked}
        data-testid={`checkbox-disabled-${checked}`}
      >
        <CheckboxControl>
          <CheckboxIndicator>
            <Check />
          </CheckboxIndicator>
          <CheckboxIndicator indeterminate>
            <Minus />
          </CheckboxIndicator>
        </CheckboxControl>
        <CheckboxLabel>Disabled, {String(checked)}</CheckboxLabel>
        <CheckboxInput />
      </CheckboxRoot>
    ))}
  </>
);

/** Click Archived or press Space on it: it stays checked, and focus stays on it. Terms is invalid: its box has the error border, and its input is `aria-invalid`. */
export const ReadOnlyAndInvalid: StoryFn<typeof meta> = () => (
  <>
    <CheckboxRoot readOnly defaultChecked data-testid='checkbox-readonly'>
      <CheckboxControl>
        <CheckboxIndicator>
          <Check />
        </CheckboxIndicator>
        <CheckboxIndicator indeterminate>
          <Minus />
        </CheckboxIndicator>
      </CheckboxControl>
      <CheckboxLabel>Archived (read-only)</CheckboxLabel>
      <CheckboxInput />
    </CheckboxRoot>
    <CheckboxRoot invalid data-testid='checkbox-invalid'>
      <CheckboxControl>
        <CheckboxIndicator>
          <Check />
        </CheckboxIndicator>
        <CheckboxIndicator indeterminate>
          <Minus />
        </CheckboxIndicator>
      </CheckboxControl>
      <CheckboxLabel>Accept the terms</CheckboxLabel>
      <CheckboxDescription>You have to accept the terms to go on.</CheckboxDescription>
      <CheckboxInput />
    </CheckboxRoot>
  </>
);

/** Press Submit: the browser stops it until the terms are checked. Check them and submit: the form sends tos=on&news=weekly. Uncheck Weekly news, then press Reset: it is checked again. */
export const RequiredInAForm: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState('');
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(formEntries(event.currentTarget));
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit}>
      <CheckboxRoot name='tos' required data-testid='checkbox-tos'>
        <CheckboxControl>
          <CheckboxIndicator>
            <Check />
          </CheckboxIndicator>
          <CheckboxIndicator indeterminate>
            <Minus />
          </CheckboxIndicator>
        </CheckboxControl>
        <CheckboxLabel>Accept the terms (required)</CheckboxLabel>
        <CheckboxInput />
      </CheckboxRoot>
      <CheckboxRoot name='news' value='weekly' defaultChecked data-testid='checkbox-news'>
        <CheckboxControl>
          <CheckboxIndicator>
            <Check />
          </CheckboxIndicator>
          <CheckboxIndicator indeterminate>
            <Minus />
          </CheckboxIndicator>
        </CheckboxControl>
        <CheckboxLabel>Weekly news</CheckboxLabel>
        <CheckboxDescription>
          Sent as news=weekly while checked; Reset brings the default back.
        </CheckboxDescription>
        <CheckboxInput />
      </CheckboxRoot>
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

/** Click Save: the value line below stays as it is until the two-second save ends, as `onCheckedChange` cancels every press meanwhile. Then the press counts again. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState<CheckedState>('indeterminate');
  const [saving, setSaving] = useState(false);
  const handleCheckedChange = (next: CheckedState, details: ChangeDetails) => {
    if (saving) {
      details.cancel();
      return;
    }
    setChecked(next);
    setSaving(true);
    setTimeout(() => setSaving(false), 2000);
  };
  return (
    <>
      <CheckboxRoot
        checked={checked}
        onCheckedChange={handleCheckedChange}
        data-testid='checkbox-controlled'
      >
        <CheckboxControl>
          <CheckboxIndicator>
            <Check />
          </CheckboxIndicator>
          <CheckboxIndicator indeterminate>
            <Minus />
          </CheckboxIndicator>
        </CheckboxControl>
        <CheckboxLabel>Sync on save</CheckboxLabel>
        <CheckboxInput />
      </CheckboxRoot>
      <output data-testid='checked'>
        {String(checked)}
        {saving ? ' (saving…)' : ''}
      </output>
    </>
  );
};

/** Click React: the value below becomes ["Vue","React"], in the order of the presses. Svelte is disabled and keeps its state. */
export const Group: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['Vue']);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <>
      <CheckboxGroupRoot
        aria-label='Frameworks'
        name='framework'
        value={value}
        onValueChange={handleValueChange}
        data-testid='checkbox-group'
      >
        {FRAMEWORKS.map(framework => (
          <CheckboxRoot key={framework} value={framework} disabled={framework === 'Svelte'}>
            <CheckboxControl>
              <CheckboxIndicator>
                <Check />
              </CheckboxIndicator>
              <CheckboxIndicator indeterminate>
                <Minus />
              </CheckboxIndicator>
            </CheckboxControl>
            <CheckboxLabel>{framework}</CheckboxLabel>
            <CheckboxInput />
          </CheckboxRoot>
        ))}
      </CheckboxGroupRoot>
      <output data-testid='value'>{JSON.stringify(value)}</output>
    </>
  );
};

/** Press Submit: the browser stops it and points at React, as the group is `required` and nothing is checked. Check Vue and submit: the form sends stack=Vue. */
export const RequiredGroup: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState('');
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(formEntries(event.currentTarget));
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit}>
      <CheckboxGroupRoot aria-label='Stack' name='stack' required data-testid='checkbox-group'>
        <CheckboxGroupInput />
        {FRAMEWORKS.map(framework => (
          <CheckboxRoot key={framework} value={framework}>
            <CheckboxControl>
              <CheckboxIndicator>
                <Check />
              </CheckboxIndicator>
              <CheckboxIndicator indeterminate>
                <Minus />
              </CheckboxIndicator>
            </CheckboxControl>
            <CheckboxLabel>{framework}</CheckboxLabel>
            <CheckboxInput />
          </CheckboxRoot>
        ))}
      </CheckboxGroupRoot>
      <button type='submit' data-testid='submit'>
        Submit
      </button>
      <output data-testid='submitted'>{submitted || 'Not submitted'}</output>
    </form>
  );
};

/** All frameworks starts with a dash, as only Vue is checked. Click it: every enabled framework checks, and Svelte (disabled, unchecked) keeps it a dash. Click it again: all clear. Its input names the four in `aria-controls`. */
export const SelectAll: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['Vue']);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <>
      <CheckboxGroupRoot
        aria-label='Frameworks'
        value={value}
        onValueChange={handleValueChange}
        data-testid='checkbox-group'
      >
        <CheckboxRoot parent data-testid='checkbox-all'>
          <CheckboxControl>
            <CheckboxIndicator>
              <Check />
            </CheckboxIndicator>
            <CheckboxIndicator indeterminate>
              <Minus />
            </CheckboxIndicator>
          </CheckboxControl>
          <CheckboxLabel>All frameworks</CheckboxLabel>
          <CheckboxInput />
        </CheckboxRoot>
        <div>
          {FRAMEWORKS.map(framework => (
            <CheckboxRoot key={framework} value={framework} disabled={framework === 'Svelte'}>
              <CheckboxControl>
                <CheckboxIndicator>
                  <Check />
                </CheckboxIndicator>
                <CheckboxIndicator indeterminate>
                  <Minus />
                </CheckboxIndicator>
              </CheckboxControl>
              <CheckboxLabel>{framework}</CheckboxLabel>
              <CheckboxInput />
            </CheckboxRoot>
          ))}
        </div>
      </CheckboxGroupRoot>
      <output data-testid='value'>{JSON.stringify(value)}</output>
    </>
  );
};

/** `parentCounts='enabled'`: Svelte is disabled, so React, Solid and Vue checked show All as checked. Press Disable every framework and All is disabled too. */
export const SelectAllEnabled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['React', 'Solid', 'Vue']);
  const [locked, setLocked] = useState(false);
  const handleValueChange = (next: string[]) => setValue(next);
  const handleLockClick = () => setLocked(!locked);
  return (
    <>
      <CheckboxGroupRoot
        aria-label='Frameworks'
        value={value}
        onValueChange={handleValueChange}
        parentCounts='enabled'
        data-testid='checkbox-group'
      >
        <CheckboxRoot parent data-testid='checkbox-all'>
          <CheckboxControl>
            <CheckboxIndicator>
              <Check />
            </CheckboxIndicator>
            <CheckboxIndicator indeterminate>
              <Minus />
            </CheckboxIndicator>
          </CheckboxControl>
          <CheckboxLabel>All frameworks</CheckboxLabel>
          <CheckboxInput />
        </CheckboxRoot>
        <div>
          {FRAMEWORKS.map(framework => (
            <CheckboxRoot
              key={framework}
              value={framework}
              disabled={locked || framework === 'Svelte'}
            >
              <CheckboxControl>
                <CheckboxIndicator>
                  <Check />
                </CheckboxIndicator>
                <CheckboxIndicator indeterminate>
                  <Minus />
                </CheckboxIndicator>
              </CheckboxControl>
              <CheckboxLabel>{framework}</CheckboxLabel>
              <CheckboxInput />
            </CheckboxRoot>
          ))}
        </div>
      </CheckboxGroupRoot>
      <button type='button' onClick={handleLockClick} data-testid='lock'>
        {locked ? 'Enable' : 'Disable'} every framework
      </button>
    </>
  );
};

const remember = createCheckboxController();
const stack = createCheckboxGroupController();

const toggleRemember = () => remember.toggle();
const checkAll = () => stack.setAll(true);
const clearAll = () => stack.setAll(false);

/** Controllers drive the boxes from outside, with the reason `imperative`: Toggle flips Remember me, Check all and Clear all set every enabled framework. */
export const Controllers: StoryFn<typeof meta> = () => (
  <>
    <CheckboxRoot controller={remember}>
      <CheckboxControl>
        <CheckboxIndicator>
          <Check />
        </CheckboxIndicator>
        <CheckboxIndicator indeterminate>
          <Minus />
        </CheckboxIndicator>
      </CheckboxControl>
      <CheckboxLabel>Remember me</CheckboxLabel>
      <CheckboxInput />
    </CheckboxRoot>
    <button type='button' onClick={toggleRemember}>
      Toggle
    </button>
    <CheckboxGroupRoot
      aria-label='Frameworks'
      controller={stack}
      defaultValue={['Vue']}
      data-testid='checkbox-controllers'
    >
      {FRAMEWORKS.map(framework => (
        <CheckboxRoot key={framework} value={framework} disabled={framework === 'Svelte'}>
          <CheckboxControl>
            <CheckboxIndicator>
              <Check />
            </CheckboxIndicator>
            <CheckboxIndicator indeterminate>
              <Minus />
            </CheckboxIndicator>
          </CheckboxControl>
          <CheckboxLabel>{framework}</CheckboxLabel>
          <CheckboxInput />
        </CheckboxRoot>
      ))}
    </CheckboxGroupRoot>
    <div>
      <button type='button' onClick={checkAll}>
        Check all
      </button>
      <button type='button' onClick={clearAll}>
        Clear all
      </button>
    </div>
  </>
);
