import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  RadioGroupDescription,
  RadioGroupItem,
  RadioGroupItemControl,
  RadioGroupItemInput,
  RadioGroupItemText,
  RadioGroupRoot,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/RadioGroup',
  component: RadioGroupRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled RadioGroup primitive on the behaviors kernel (APG `radio-group`): native `input type="radio"`s inside `label`s, one tab stop (the checked radio, else the first enabled one), arrows on both axes move focus, check the radio they reach and wrap; Space checks the focused one; Home and End do nothing, as on native radios. With `itemTabStops` every item (the label) is a tab stop instead, and Space or Enter on it checks it and focuses its radio (Ark SegmentGroup, used by the lab SegmentedControl). Forms get `name=value` of the checked radio and `form.reset()` brings the default back. Every part but `RadioGroupRoot` takes its item\'s `value` (and `disabled`). The control (`aria-hidden`) carries `data-state`, `data-hover`, `data-active` and `data-focus-visible`. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof RadioGroupRoot>;

export default meta;

const itemClass = 'flex items-center gap-8 data-disabled:opacity-50';
const controlClass =
  'size-16 rounded-full border border-border-primary data-[state=checked]:border-4 data-[state=checked]:border-bg-fill-brand data-hover:border-border-brand data-focus-visible:ring-3 data-focus-visible:ring-focus-primary';

const SIZES = ['small', 'medium', 'large'];

export const RovingAndSelectFollowsFocus: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('medium');
  const handleValueChange = (next: string | null) => setValue(next);
  return (
    <div className='flex flex-col gap-8'>
      <RadioGroupRoot
        aria-label='Size'
        value={value}
        onValueChange={handleValueChange}
        data-testid='radio-group'
        className='flex flex-col gap-8'
      >
        {SIZES.map(size => (
          <RadioGroupItem key={size} value={size} className={itemClass}>
            <RadioGroupItemControl value={size} className={controlClass} />
            <RadioGroupItemText value={size}>{size}</RadioGroupItemText>
            <RadioGroupItemInput value={size} className='sr-only' />
          </RadioGroupItem>
        ))}
      </RadioGroupRoot>
      <output data-testid='value'>{JSON.stringify(value)}</output>
    </div>
  );
};

export const DisabledItem: StoryFn<typeof meta> = () => (
  <RadioGroupRoot
    aria-label='Size'
    defaultValue='small'
    data-testid='radio-group'
    className='flex flex-col gap-8'
  >
    {SIZES.map(size => (
      <RadioGroupItem key={size} value={size} disabled={size === 'medium'} className={itemClass}>
        <RadioGroupItemControl value={size} disabled={size === 'medium'} className={controlClass} />
        <RadioGroupItemText value={size} disabled={size === 'medium'}>
          {size}
          {size === 'medium' && ' (disabled, arrows skip it)'}
        </RadioGroupItemText>
        <RadioGroupItemInput value={size} disabled={size === 'medium'} className='sr-only' />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);

export const DisabledGroup: StoryFn<typeof meta> = () => (
  <RadioGroupRoot
    aria-label='Size'
    defaultValue='small'
    disabled
    data-testid='radio-group'
    className='flex flex-col gap-8'
  >
    {SIZES.map(size => (
      <RadioGroupItem key={size} value={size} className={itemClass}>
        <RadioGroupItemControl value={size} className={controlClass} />
        <RadioGroupItemText value={size}>{size}</RadioGroupItemText>
        <RadioGroupItemInput value={size} className='sr-only' />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);

export const Horizontal: StoryFn<typeof meta> = () => (
  <RadioGroupRoot
    aria-label='Size'
    orientation='horizontal'
    defaultValue='small'
    data-testid='radio-group'
    className='flex gap-16'
  >
    {SIZES.map(size => (
      <RadioGroupItem key={size} value={size} className={itemClass}>
        <RadioGroupItemControl value={size} className={controlClass} />
        <RadioGroupItemText value={size}>{size}</RadioGroupItemText>
        <RadioGroupItemInput value={size} className='sr-only' />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);

export const InAForm: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      [...new FormData(event.currentTarget)].map(([name, value]) => `${name}=${value}`).join('&'),
    );
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit} className='flex flex-col gap-8 w-320'>
      <RadioGroupRoot
        aria-label='Size'
        name='size'
        required
        data-testid='radio-group'
        className='flex flex-col gap-8'
      >
        {SIZES.map(size => (
          <RadioGroupItem key={size} value={size} className={itemClass}>
            <RadioGroupItemControl value={size} className={controlClass} />
            <RadioGroupItemText value={size}>{size}</RadioGroupItemText>
            <RadioGroupDescription value={size} className='text-text-secondary'>
              Sent as size={size} while checked.
            </RadioGroupDescription>
            <RadioGroupItemInput value={size} className='sr-only' />
          </RadioGroupItem>
        ))}
      </RadioGroupRoot>
      <div className='flex gap-8'>
        <button type='submit' data-testid='submit'>
          Submit (required)
        </button>
        <button type='reset' data-testid='reset'>
          Reset
        </button>
      </div>
      <output data-testid='submitted'>{submitted || 'Not submitted'}</output>
    </form>
  );
};
