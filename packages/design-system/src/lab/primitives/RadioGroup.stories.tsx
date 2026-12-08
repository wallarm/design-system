import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  RadioGroupDescription,
  RadioGroupIndicator,
  RadioGroupItem,
  RadioGroupItemControl,
  RadioGroupItemInput,
  RadioGroupItemText,
  RadioGroupRoot,
} from '@wallarm-org/behaviors/react';
import { Dot } from '../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  segmentedControlIndicatorClasses,
  segmentedControlItemClasses,
  segmentedControlRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/RadioGroup',
  component: RadioGroupRoot,
} satisfies Meta<typeof RadioGroupRoot>;

export default meta;

// The DS Radio look (components/Radio), which has no recipe yet: its item, indicator, label and
// description classes, keyed on the parts' `data-slot` and state attributes. The control draws the
// circle from `data-state`, `data-hover`, `data-active` and `data-focus-visible`; the dot shows
// only while it is checked.
const item = cn(
  'items-center gap-x-8 font-sans',
  'not-has-[[data-slot=radio-group-description]]:flex',
  'has-[[data-slot=radio-group-description]]:grid has-[[data-slot=radio-group-description]]:grid-cols-[16px_auto]',
  'not-data-disabled:cursor-pointer data-disabled:cursor-not-allowed data-disabled:opacity-50',
);
const control = cn(
  'group flex items-center justify-center self-start my-2 size-16',
  'rounded-full shadow-xs overlay transition-all data-focus-visible:ring-3',
  '[&_svg]:icon-md [&_svg]:text-icon-primary-alt [&_svg]:shrink-0 [&_svg]:pointer-events-none [&_svg]:stroke-6',
  'bg-bg-surface-3 border border-border-primary',
  '[&[data-state=unchecked][data-hover]:not([data-active])]:bg-states-primary-hover',
  '[&[data-state=unchecked][data-active]]:bg-states-primary-pressed',
  '[&[data-state=unchecked][data-focus-visible]]:ring-focus-primary',
  'data-[state=checked]:bg-bg-fill-brand data-[state=checked]:border-bg-fill-brand',
  '[&[data-state=checked][data-hover]:not([data-active])]:overlay-states-on-fill-hover',
  '[&[data-state=checked][data-active]]:overlay-states-on-fill-hover',
  '[&[data-state=checked][data-focus-visible]]:overlay-states-on-fill-hover',
  '[&[data-state=checked][data-focus-visible]]:ring-focus-brand',
);
const dot = 'group-not-data-[state=checked]:hidden';
const label = 'flex gap-4 text-sm font-normal text-text-primary';
const description = 'col-start-2 text-sm font-normal text-text-secondary';
const column = 'flex flex-col gap-8';
const submitButton = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const resetButton = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const note = 'text-sm text-text-secondary';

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
    <div className={column}>
      <RadioGroupRoot
        aria-label='Size'
        value={value}
        onValueChange={handleValueChange}
        data-testid='radio-group'
        className={column}
      >
        {SIZES.map(size => (
          <RadioGroupItem key={size.value} value={size.value} className={item}>
            <RadioGroupItemControl value={size.value} className={control}>
              <Dot className={dot} />
            </RadioGroupItemControl>
            <RadioGroupItemText value={size.value} className={label}>
              {size.label}
            </RadioGroupItemText>
            <RadioGroupItemInput value={size.value} className='sr-only' />
          </RadioGroupItem>
        ))}
      </RadioGroupRoot>
      <output data-testid='value' className={note}>
        {JSON.stringify(value)}
      </output>
    </div>
  );
};

/** Tab to Small and press Down Arrow: Large is checked, because the arrows skip the disabled Medium. A click on Medium does nothing. */
export const DisabledItem: StoryFn<typeof meta> = () => (
  <RadioGroupRoot
    aria-label='Size'
    defaultValue='small'
    data-testid='radio-group'
    className={column}
  >
    {SIZES.map(size => {
      const disabled = size.value === 'medium';
      return (
        <RadioGroupItem key={size.value} value={size.value} disabled={disabled} className={item}>
          <RadioGroupItemControl value={size.value} disabled={disabled} className={control}>
            <Dot className={dot} />
          </RadioGroupItemControl>
          <RadioGroupItemText value={size.value} disabled={disabled} className={label}>
            {size.label}
            {disabled && ' (disabled, arrows skip it)'}
          </RadioGroupItemText>
          <RadioGroupItemInput value={size.value} disabled={disabled} className='sr-only' />
        </RadioGroupItem>
      );
    })}
  </RadioGroupRoot>
);

/** Press Tab or click an option: nothing happens. `disabled` on the root disables every radio, so the group has no tab stop. */
export const DisabledGroup: StoryFn<typeof meta> = () => (
  <RadioGroupRoot
    aria-label='Size'
    defaultValue='small'
    disabled
    data-testid='radio-group'
    className={column}
  >
    {SIZES.map(size => (
      <RadioGroupItem key={size.value} value={size.value} className={item}>
        <RadioGroupItemControl value={size.value} className={control}>
          <Dot className={dot} />
        </RadioGroupItemControl>
        <RadioGroupItemText value={size.value} className={label}>
          {size.label}
        </RadioGroupItemText>
        <RadioGroupItemInput value={size.value} className='sr-only' />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);

/** Tab to Small and press Down Arrow: focus moves to Medium, but Small stays checked. A click on Large checks nothing either. The radios stay enabled, so a form still submits `small`. */
export const ReadOnly: StoryFn<typeof meta> = () => (
  <RadioGroupRoot
    aria-label='Size'
    defaultValue='small'
    readOnly
    data-testid='radio-group'
    className={column}
  >
    {SIZES.map(size => (
      <RadioGroupItem key={size.value} value={size.value} className={item}>
        <RadioGroupItemControl value={size.value} className={control}>
          <Dot className={dot} />
        </RadioGroupItemControl>
        <RadioGroupItemText value={size.value} className={label}>
          {size.label}
        </RadioGroupItemText>
        <RadioGroupItemInput value={size.value} className='sr-only' />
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
    className='flex gap-16'
  >
    {SIZES.map(size => (
      <RadioGroupItem key={size.value} value={size.value} className={item}>
        <RadioGroupItemControl value={size.value} className={control}>
          <Dot className={dot} />
        </RadioGroupItemControl>
        <RadioGroupItemText value={size.value} className={label}>
          {size.label}
        </RadioGroupItemText>
        <RadioGroupItemInput value={size.value} className='sr-only' />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);

/** Press Submit: the browser stops it until a size is checked. Check Large and submit: the form sends size=large. Press Reset: no size is checked again. */
export const InAForm: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      [...new FormData(event.currentTarget)].map(([name, value]) => `${name}=${value}`).join('&'),
    );
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit} className='flex w-320 flex-col gap-12'>
      <RadioGroupRoot
        aria-label='Size'
        name='size'
        required
        data-testid='radio-group'
        className={column}
      >
        {SIZES.map(size => (
          <RadioGroupItem key={size.value} value={size.value} className={item}>
            <RadioGroupItemControl value={size.value} className={control}>
              <Dot className={dot} />
            </RadioGroupItemControl>
            <RadioGroupItemText value={size.value} className={label}>
              {size.label}
            </RadioGroupItemText>
            <RadioGroupDescription value={size.value} className={description}>
              Sent as size={size.value} while checked.
            </RadioGroupDescription>
            <RadioGroupItemInput value={size.value} className='sr-only' />
          </RadioGroupItem>
        ))}
      </RadioGroupRoot>
      <div className='flex gap-8'>
        <button type='submit' data-testid='submit' className={submitButton}>
          Submit (required)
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

const VIEWS = ['Board', 'List', 'Timeline'];
// The DS SegmentedControl look: the track is `relative`, so it positions the pill.
const track = cn(segmentedControlRecipe({ fullWidth: false }), 'relative');
const segment = cn(
  segmentedControlItemClasses,
  'has-focus-visible:ring-3 has-focus-visible:ring-focus-primary data-[state=checked]:text-text-primary',
);

/** Click Timeline: the pill slides from Board, and only on that move. Tab through the segments: each one is a tab stop (`itemTabStops`), and Space checks it. */
export const SegmentedIndicator: StoryFn<typeof meta> = () => (
  <RadioGroupRoot
    aria-label='View'
    orientation='horizontal'
    defaultValue='Board'
    itemTabStops
    data-testid='segments'
    className={track}
  >
    <RadioGroupIndicator className={segmentedControlIndicatorClasses} />
    {VIEWS.map(view => (
      <RadioGroupItem key={view} value={view} className={segment}>
        {view}
        <RadioGroupItemInput value={view} className='sr-only' />
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
);
