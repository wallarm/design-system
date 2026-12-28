import { useState } from 'react';

import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts, useAction } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { buttonBaseRecipe, buttonRecipe, cn, fieldErrorClasses } from '../../../../recipes';

// The rating from "Your first component", twice: once with `loop` changed, once with the number
// keys added in the star's `keydown`. Everything else is the guide's primitive as written there.

type RatingReason = 'item-press' | 'list-navigation';

interface RatingOptions {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number, details: ChangeDetails<RatingReason>) => void;
}

interface RatingState {
  value: number;
  stop: string | null;
}

const starOf = (value: number) => (value > 0 ? String(value) : null);

const ratingState = (options: RatingOptions): RatingState => {
  const value = options.value ?? options.defaultValue ?? 0;
  return { value, stop: starOf(value) };
};

// Change a rule: `loop` returns false, so the arrows stop at either end.
const clampedRating = definePrimitive({
  name: 'clampedRating',
  state: ratingState,
  options: { value: 'number' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'both',
      loop: () => false,
      preferred: state => starOf(state.value),
      remember: false,
    });
    return {
      roving,
      set: (value: number, reason: RatingReason = 'item-press', event?: Event) =>
        roving.keys().includes(String(value)) && change('value', value, { reason, event }),
    };
  },
  slots: {
    root: { role: 'radiogroup' },
    star: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        'aria-checked': state.value === Number(view.key),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
        'data-state': state.value >= Number(view.key) ? 'on' : 'off',
      }),
      press: (ctx, event) => ctx.api.set(Number(ctx.key), 'item-press', event),
      on: {
        keydown: (event, ctx) => {
          const to = ctx.api.roving.keydown(event);
          if (to) ctx.api.set(Number(to), 'list-navigation', event);
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

// Add a key: the star's `keydown` handles a digit before roving focus sees the press.
const numberRating = definePrimitive({
  name: 'numberRating',
  state: ratingState,
  options: { value: 'number' },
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
  slots: {
    root: { role: 'radiogroup' },
    star: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        'aria-checked': state.value === Number(view.key),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
        'data-state': state.value >= Number(view.key) ? 'on' : 'off',
      }),
      press: (ctx, event) => ctx.api.set(Number(ctx.key), 'item-press', event),
      on: {
        keydown: (event, ctx) => {
          const modified = event.ctrlKey || event.metaKey || event.altKey;
          if (!modified && ctx.api.roving.keys().includes(event.key)) {
            event.preventDefault();
            ctx.api.roving.focus(event.key);
            ctx.api.set(Number(event.key), 'list-navigation', event);
            return;
          }
          const to = ctx.api.roving.keydown(event);
          if (to) ctx.api.set(Number(to), 'list-navigation', event);
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

const ClampedRating = createParts(clampedRating, { root: 'div', star: 'button' });
const NumberRating = createParts(numberRating, { root: 'div', star: 'button' });

const meta = {
  title: 'Behaviors/Examples/Core/Customize a behavior',
  component: NumberRating.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof NumberRating.Root>;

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
const buttonBase = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  // useAction writes `data-pending` and `aria-disabled` while the handler runs.
  'data-[pending]:cursor-wait data-[pending]:opacity-60',
);
const primaryButton = cn(buttonBase, buttonRecipe({ variant: 'primary', color: 'brand' }));
const outlineButton = cn(buttonBase, buttonRecipe({ variant: 'outline', color: 'neutral' }));
const note = 'text-sm text-text-secondary';

/** Focus the third star and press 5: focus jumps to the fifth star and checks it. Right Arrow from 5 still loops to 1, and Home and End still work. */
export const NumberKeys: StoryFn<typeof meta> = () => {
  const [last, setLast] = useState('none yet');
  const handleValueChange = (next: number, details: ChangeDetails<RatingReason>) => {
    setLast(`${next}, ${details.reason}`);
  };
  return (
    <div data-testid='customize-number-keys' className='flex flex-col gap-8'>
      <NumberRating.Root
        aria-label='Rating with number keys'
        defaultValue={3}
        onValueChange={handleValueChange}
        className={ratingClasses}
      >
        {STARS.map(star => (
          <NumberRating.Star
            key={star}
            value={star}
            aria-label={`${star} of 5`}
            className={starClasses}
          />
        ))}
      </NumberRating.Root>
      <output className={note}>Last change: {last}</output>
    </div>
  );
};

/** Focus the third star and press Right Arrow twice: the rating reaches 5 and stays there. Left Arrow from the first star stays on 1 too, since `loop` is false. */
export const NoLoop: StoryFn<typeof meta> = () => (
  <ClampedRating.Root
    aria-label='Rating that stops at the ends'
    defaultValue={3}
    className={ratingClasses}
    data-testid='customize-no-loop'
  >
    {STARS.map(star => (
      <ClampedRating.Star
        key={star}
        value={star}
        aria-label={`${star} of 5`}
        className={starClasses}
      />
    ))}
  </ClampedRating.Root>
);

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Press Block IP: it reads Blocking… for 1.5 seconds and further presses do nothing, then the count goes up. Press Block a protected IP: it waits the same, then fails and shows why. */
export const WaitForHandler: StoryFn<typeof meta> = () => {
  const [blocked, setBlocked] = useState(0);
  const handleBlock = async () => {
    await wait(1500);
    setBlocked(count => count + 1);
  };
  const handleBlockProtected = async () => {
    await wait(1500);
    throw new Error('This IP is on the allowlist.');
  };
  const block = useAction(handleBlock);
  const blockProtected = useAction(handleBlockProtected);
  return (
    <div data-testid='customize-wait' className='flex flex-col gap-8'>
      <div className='flex gap-8'>
        <button type='button' className={primaryButton} {...block.props}>
          {block.pending ? 'Blocking…' : 'Block IP'}
        </button>
        <button type='button' className={outlineButton} {...blockProtected.props}>
          {blockProtected.pending ? 'Blocking…' : 'Block a protected IP'}
        </button>
      </div>
      <output className={note}>Blocked: {blocked}</output>
      {blockProtected.error instanceof Error && (
        <p role='alert' className={fieldErrorClasses}>
          The IP wasn't blocked: {blockProtected.error.message}
        </p>
      )}
    </div>
  );
};
