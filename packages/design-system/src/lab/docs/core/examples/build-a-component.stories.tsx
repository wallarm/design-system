import { useState } from 'react';

import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { buttonBaseRecipe, buttonRecipe, cn } from '../../../../recipes';

// The rating from "Build a component": the page's primitive, classes and parts, as written there.
// The stories render the parts with the classes; the page wraps them in Rating and RatingStar.

type RatingReason = 'item-press' | 'list-navigation';

interface RatingOptions {
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<RatingReason>) => void;
}

interface RatingState {
  value: number;
  stop: string | null;
  disabled: boolean;
}

const starOf = (value: number) => (value > 0 ? String(value) : null);

const rating = definePrimitive({
  name: 'rating',
  state: (options: RatingOptions): RatingState => {
    const value = options.value ?? options.defaultValue ?? 0;
    return { value, stop: starOf(value), disabled: false };
  },
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'number', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'both',
      loop: () => true,
      preferred: state => starOf(state.value),
      remember: false,
    });
    return {
      roving,
      set: (value: number, reason: RatingReason = 'item-press', event?: Event) =>
        roving.keys().includes(String(value)) && change('value', value, { reason, event }),
    };
  },
  agent: { actions: { setValue: (api, value: number) => api.set(value) } },
  slots: {
    root: {
      role: 'radiogroup',
      attrs: state => ({
        'aria-disabled': state.disabled || undefined,
        'data-disabled': state.disabled ? '' : undefined,
      }),
    },
    star: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        disabled: state.disabled || undefined,
        'aria-checked': state.value === Number(view.key),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), state.disabled),
        'data-state': state.value >= Number(view.key) ? 'on' : 'off',
      }),
      press: (ctx, event) => ctx.api.set(Number(ctx.key), 'item-press', event),
      on: {
        keydown: (event, ctx) => {
          const to = ctx.api.roving.keydown(event);
          if (to) ctx.api.set(Number(to), 'list-navigation', event);
        },
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, { disabled: ctx.store.get().disabled }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: ctx.store.get().disabled }),
    },
  },
});

const RatingParts = createParts(rating, { root: 'div', star: 'button' });

const meta = {
  title: 'Behaviors/Examples/Core/Build a component',
  component: RatingParts.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof RatingParts.Root>;

export default meta;

const STARS = ['1', '2', '3', '4', '5'];

const ratingClasses = 'inline-flex items-center gap-2';
const starClasses = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: true,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  "text-lg text-icon-secondary before:content-['☆']",
  "data-[state=on]:text-text-warning data-[state=on]:before:content-['★']",
);
const buttonClasses = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const stackClasses = 'flex flex-col gap-12';
const noteClasses = 'text-sm text-text-secondary';

/** Click the fourth star: four stars fill and the line below reads `4, item-press, from mouse`. Then press Left Arrow: focus and the check move to 3, and it reads `list-navigation, from keyboard`. Home and End go to the ends, and the arrows loop. */
export const Finished: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState(3);
  const [last, setLast] = useState('none yet');
  const handleValueChange = (next: number, details: ChangeDetails<RatingReason>) => {
    setValue(next);
    setLast(`${next}, ${details.reason}, from ${details.source}`);
  };
  return (
    <div data-testid='build-finished' className={stackClasses}>
      <RatingParts.Root
        aria-label='Detection accuracy'
        value={value}
        onValueChange={handleValueChange}
        className={ratingClasses}
      >
        {STARS.map(star => (
          <RatingParts.Star
            key={star}
            value={star}
            aria-label={`${star} of 5`}
            className={starClasses}
          />
        ))}
      </RatingParts.Root>
      <output className={noteClasses}>Last change: {last}</output>
    </div>
  );
};

/** Focus 3 and press Right Arrow: focus moves to 4 and checks it. Nothing shows which star is checked, as no class reads `data-state` yet, but the keys, focus and ARIA already work. */
export const Unstyled: StoryFn<typeof meta> = () => (
  <RatingParts.Root
    aria-label='Unstyled rating'
    defaultValue={3}
    className='flex gap-8'
    data-testid='build-unstyled'
  >
    {STARS.map(star => (
      <RatingParts.Star key={star} value={star} aria-label={`${star} of 5`}>
        {star}
      </RatingParts.Star>
    ))}
  </RatingParts.Root>
);

/** The parent refuses every change. Click 2, then press Right Arrow: focus moves to 3, but 2 stays checked and the line reads `refused 3`. Press Tab, then Shift+Tab: focus comes back to 2, the checked star. */
export const Refused: StoryFn<typeof meta> = () => {
  const [last, setLast] = useState('none yet');
  const handleValueChange = (next: number, details: ChangeDetails<RatingReason>) => {
    details.cancel();
    setLast(`refused ${next}`);
  };
  return (
    <div data-testid='build-refused' className={stackClasses}>
      <RatingParts.Root
        aria-label='Locked rating'
        defaultValue={2}
        onValueChange={handleValueChange}
        className={ratingClasses}
      >
        {STARS.map(star => (
          <RatingParts.Star
            key={star}
            value={star}
            aria-label={`${star} of 5`}
            className={starClasses}
          />
        ))}
      </RatingParts.Root>
      <output className={noteClasses}>Last change: {last}</output>
    </div>
  );
};

/** Press Ask the agent for 4 stars: four stars fill and the line reads `4, item-press, from agent`. The agent finds the rating by its name, Agent rating. */
export const AskAnAgent: StoryFn<typeof meta> = () => {
  // Created before the rating renders, so the agent hears it as it is made.
  const [agent] = useState(() => createAgent());
  const [value, setValue] = useState(0);
  const [last, setLast] = useState('none yet');
  const handleValueChange = (next: number, details: ChangeDetails<RatingReason>) => {
    setValue(next);
    setLast(`${next}, ${details.reason}, from ${details.source}`);
  };
  const handleAsk = async () => {
    const outcome = await agent.act({
      steps: [{ ref: 'Agent rating', action: 'setValue', args: [4] }],
    });
    if (!outcome.ok) setLast(`refused: ${outcome.error?.message}`);
  };
  return (
    <div data-testid='build-agent' className={stackClasses}>
      <button type='button' className={buttonClasses} onClick={handleAsk}>
        Ask the agent for 4 stars
      </button>
      <RatingParts.Root
        aria-label='Agent rating'
        value={value}
        onValueChange={handleValueChange}
        className={ratingClasses}
      >
        {STARS.map(star => (
          <RatingParts.Star
            key={star}
            value={star}
            aria-label={`${star} of 5`}
            className={starClasses}
          />
        ))}
      </RatingParts.Root>
      <output className={noteClasses}>Last change: {last}</output>
    </div>
  );
};

/** `disabled` on the root: every star is a native disabled button, so Tab skips the rating and a click does nothing. The button recipe dims them. */
export const Disabled: StoryFn<typeof meta> = () => (
  <RatingParts.Root
    aria-label='Disabled rating'
    defaultValue={3}
    disabled
    className={ratingClasses}
    data-testid='build-disabled'
  >
    {STARS.map(star => (
      <RatingParts.Star
        key={star}
        value={star}
        aria-label={`${star} of 5`}
        className={starClasses}
      />
    ))}
  </RatingParts.Root>
);
