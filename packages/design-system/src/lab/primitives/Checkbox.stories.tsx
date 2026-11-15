import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { type CheckedState, groupChecked, toggleAll } from '@wallarm-org/behaviors';
import {
  CheckboxControl,
  CheckboxDescription,
  CheckboxGroupRoot,
  CheckboxInput,
  CheckboxLabel,
  CheckboxRoot,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Checkbox',
  component: CheckboxRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled Checkbox primitive on the behaviors kernel (APG `checkbox`): a native `input type="checkbox"` inside a `label`, so a click anywhere on the label and Space toggle it, and forms get `name=value` while it is checked. `checked` is `true`, `false` or `"indeterminate"` (the input\'s `indeterminate` property); a press makes an indeterminate box checked. The control (`aria-hidden`) carries `data-state`, `data-hover`, `data-active` and `data-focus-visible`. `CheckboxGroupRoot` (`role="group"`) keeps one `string[]` value; each `CheckboxRoot` inside it is keyed by its `value`. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof CheckboxRoot>;

export default meta;

const rootClass = 'flex items-center gap-8 data-disabled:opacity-50';
const controlClass =
  'size-16 border border-border-primary rounded-4 data-[state=checked]:bg-bg-fill-brand data-[state=indeterminate]:bg-bg-fill-brand data-hover:border-border-brand data-focus-visible:ring-3 data-focus-visible:ring-focus-primary';

const FRAMEWORKS = ['react', 'solid', 'vue', 'svelte'];

export const TriState: StoryFn<typeof meta> = () => (
  <div className='flex flex-col gap-8'>
    {([false, true, 'indeterminate'] as CheckedState[]).map(checked => (
      <CheckboxRoot
        key={String(checked)}
        defaultChecked={checked}
        data-testid={`checkbox-${checked}`}
        className={rootClass}
      >
        <CheckboxControl className={controlClass} />
        <CheckboxLabel>Starts {String(checked)}</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
    ))}
  </div>
);

export const Disabled: StoryFn<typeof meta> = () => (
  <div className='flex flex-col gap-8'>
    {([false, true, 'indeterminate'] as CheckedState[]).map(checked => (
      <CheckboxRoot
        key={String(checked)}
        disabled
        defaultChecked={checked}
        data-testid={`checkbox-disabled-${checked}`}
        className={rootClass}
      >
        <CheckboxControl className={controlClass} />
        <CheckboxLabel>Disabled, {String(checked)}</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
    ))}
  </div>
);

export const RequiredInAForm: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      [...new FormData(event.currentTarget)].map(([name, value]) => `${name}=${value}`).join('&'),
    );
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit} className='flex flex-col gap-8 w-320'>
      <CheckboxRoot name='tos' required data-testid='checkbox-tos' className={rootClass}>
        <CheckboxControl className={controlClass} />
        <CheckboxLabel>Accept the terms (required)</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
      <CheckboxRoot
        name='news'
        value='weekly'
        defaultChecked
        data-testid='checkbox-news'
        className={rootClass}
      >
        <CheckboxControl className={controlClass} />
        <CheckboxLabel>Weekly news</CheckboxLabel>
        <CheckboxDescription className='col-start-2 text-text-secondary'>
          Sent as news=weekly while checked; Reset brings the default back.
        </CheckboxDescription>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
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

export const Group: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['vue']);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <div className='flex flex-col gap-8'>
      <CheckboxGroupRoot
        aria-label='Frameworks'
        name='framework'
        value={value}
        onValueChange={handleValueChange}
        data-testid='checkbox-group'
        className='flex flex-col gap-8'
      >
        {FRAMEWORKS.map(framework => (
          <CheckboxRoot
            key={framework}
            value={framework}
            disabled={framework === 'svelte'}
            className={rootClass}
          >
            <CheckboxControl className={controlClass} />
            <CheckboxLabel>{framework}</CheckboxLabel>
            <CheckboxInput className='sr-only' />
          </CheckboxRoot>
        ))}
      </CheckboxGroupRoot>
      <output data-testid='value'>{JSON.stringify(value)}</output>
    </div>
  );
};

export const SelectAll: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['vue']);
  const handleAllChange = () => setValue(toggleAll(FRAMEWORKS, value));
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <div className='flex flex-col gap-8'>
      <CheckboxRoot
        checked={groupChecked(FRAMEWORKS, value)}
        onCheckedChange={handleAllChange}
        data-testid='checkbox-all'
        className={rootClass}
      >
        <CheckboxControl className={controlClass} />
        <CheckboxLabel>All frameworks</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
      <CheckboxGroupRoot
        aria-label='Frameworks'
        value={value}
        onValueChange={handleValueChange}
        data-testid='checkbox-group'
        className='flex flex-col gap-8 pl-24'
      >
        {FRAMEWORKS.map(framework => (
          <CheckboxRoot key={framework} value={framework} className={rootClass}>
            <CheckboxControl className={controlClass} />
            <CheckboxLabel>{framework}</CheckboxLabel>
            <CheckboxInput className='sr-only' />
          </CheckboxRoot>
        ))}
      </CheckboxGroupRoot>
    </div>
  );
};
