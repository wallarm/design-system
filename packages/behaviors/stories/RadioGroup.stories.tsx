import { type SubmitEvent, useState } from 'react';

import {
  RadioGroupDescription,
  RadioGroupIndicator,
  RadioGroupItem,
  RadioGroupItemControl,
  RadioGroupItemInput,
  RadioGroupItemText,
  RadioGroupRoot,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Dot } from './icons';

const meta = {
  title: 'Behaviors/Primitives/RadioGroup',
  component: RadioGroupRoot,
} satisfies Meta<typeof RadioGroupRoot>;

export default meta;

const SIZES = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];

/** Tab to Medium and press Down Arrow: Large is checked and the value below reads "large". Press Down Arrow again: it wraps to Small. Left and Right Arrow move too. */
export const RovingAndSelectFollowsFocus: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string | null>('medium');
  const handleValueChange = (next: string | null) => setValue(next);
  return (
    <>
      <RadioGroupRoot
        aria-label='Size'
        value={value}
        onValueChange={handleValueChange}
        data-testid='radio-group'
      >
        {SIZES.map(size => (
          <RadioGroupItem key={size.value} value={size.value}>
            <RadioGroupItemControl value={size.value}>
              <Dot />
            </RadioGroupItemControl>
            <RadioGroupItemText value={size.value}>{size.label}</RadioGroupItemText>
            <RadioGroupItemInput value={size.value} />
          </RadioGroupItem>
        ))}
      </RadioGroupRoot>
      <output data-testid='value'>{JSON.stringify(value)}</output>
    </>
  );
};

/** Tab to Small and press Down Arrow: Large is checked, because the arrows skip the disabled Medium. A click on Medium does nothing. */
export const DisabledItem: StoryFn<typeof meta> = () => (
  <RadioGroupRoot aria-label='Size' defaultValue='small' data-testid='radio-group'>
    {SIZES.map(size => {
      const disabled = size.value === 'medium';
      return (
        <RadioGroupItem key={size.value} value={size.value} disabled={disabled}>
          <RadioGroupItemControl value={size.value} disabled={disabled}>
            <Dot />
          </RadioGroupItemControl>
          <RadioGroupItemText value={size.value} disabled={disabled}>
            {size.label}
            {disabled && ' (disabled, arrows skip it)'}
          </RadioGroupItemText>
          <RadioGroupItemInput value={size.value} disabled={disabled} />
        </RadioGroupItem>
      );
    })}
  </RadioGroupRoot>
);

/** Press Tab or click an option: nothing happens. `disabled` on the root disables every radio, so the group has no tab stop. */
export const DisabledGroup: StoryFn<typeof meta> = () => (
  <RadioGroupRoot aria-label='Size' defaultValue='small' disabled data-testid='radio-group'>
    {SIZES.map(size => (
      <RadioGroupItem key={size.value} value={size.value}>
        <RadioGroupItemControl value={size.value}>
          <Dot />
        </RadioGroupItemControl>
        <RadioGroupItemText value={size.value}>{size.label}</RadioGroupItemText>
        <RadioGroupItemInput value={size.value} />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);

/** Tab to Small and press Down Arrow: focus moves to Medium, but Small stays checked. A click on Large checks nothing either. The radios stay enabled, so a form still submits `small`. */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <RadioGroupRoot aria-label='Size' defaultValue='small' readOnly data-testid='radio-group'>
    {SIZES.map(size => (
      <RadioGroupItem key={size.value} value={size.value}>
        <RadioGroupItemControl value={size.value}>
          <Dot />
        </RadioGroupItemControl>
        <RadioGroupItemText value={size.value}>{size.label}</RadioGroupItemText>
        <RadioGroupItemInput value={size.value} />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);

/** `invalid` puts the error border on every circle and `aria-invalid` on every input. Tab to Small and press Up Arrow: it stays on Small, as `loop={false}` stops the arrows at the ends. */
export const InvalidNoLoop: StoryFn<typeof meta> = () => (
  <RadioGroupRoot aria-label='Size' invalid loop={false} data-testid='radio-group'>
    {SIZES.map(size => (
      <RadioGroupItem key={size.value} value={size.value}>
        <RadioGroupItemControl value={size.value}>
          <Dot />
        </RadioGroupItemControl>
        <RadioGroupItemText value={size.value}>{size.label}</RadioGroupItemText>
        <RadioGroupItemInput value={size.value} />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);

/** Tab to Small and press Right Arrow: Medium is checked. Down Arrow moves as well: `orientation` sets `aria-orientation`, and the arrows work on both axes either way. */
export const Horizontal: StoryFn<typeof meta> = () => (
  <RadioGroupRoot
    aria-label='Size'
    orientation='horizontal'
    defaultValue='small'
    data-testid='radio-group'
  >
    {SIZES.map(size => (
      <RadioGroupItem key={size.value} value={size.value}>
        <RadioGroupItemControl value={size.value}>
          <Dot />
        </RadioGroupItemControl>
        <RadioGroupItemText value={size.value}>{size.label}</RadioGroupItemText>
        <RadioGroupItemInput value={size.value} />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);

/** Press Submit: the browser stops it until a size is checked. Check Large and submit: the form sends size=large. Press Reset: no size is checked again. */
export const InAForm: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState('');
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      [...new FormData(event.currentTarget)]
        .map(([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`)
        .join('&'),
    );
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit}>
      <RadioGroupRoot aria-label='Size' name='size' required data-testid='radio-group'>
        {SIZES.map(size => (
          <RadioGroupItem key={size.value} value={size.value}>
            <RadioGroupItemControl value={size.value}>
              <Dot />
            </RadioGroupItemControl>
            <RadioGroupItemText value={size.value}>{size.label}</RadioGroupItemText>
            <RadioGroupDescription value={size.value}>
              Sent as size={size.value} while checked.
            </RadioGroupDescription>
            <RadioGroupItemInput value={size.value} />
          </RadioGroupItem>
        ))}
      </RadioGroupRoot>
      <div>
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

const VIEWS = ['Board', 'List', 'Timeline'];

/** Click Timeline: the pill slides from Board, and only on that move. Tab through the segments: each one is a tab stop (`itemTabStops`), and Space checks it. */
export const SegmentedIndicator: StoryFn<typeof meta> = () => (
  <RadioGroupRoot
    aria-label='View'
    orientation='horizontal'
    defaultValue='Board'
    itemTabStops
    data-testid='segments'
  >
    <RadioGroupIndicator />
    {VIEWS.map(view => (
      <RadioGroupItem key={view} value={view}>
        {view}
        <RadioGroupItemInput value={view} />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);

/** Move the mouse over the segments: with `followHover`, the pill follows the pointer and goes back to the checked segment when it leaves. */
export const IndicatorFollowsHover: StoryFn<typeof meta> = () => (
  <RadioGroupRoot
    aria-label='Period'
    orientation='horizontal'
    defaultValue='Week'
    data-testid='segments-hover'
  >
    <RadioGroupIndicator followHover />
    {['Day', 'Week', 'Month', 'Year'].map(period => (
      <RadioGroupItem key={period} value={period}>
        {period}
        <RadioGroupItemInput value={period} />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);
