import { useEffect, useRef, useState } from 'react';

import {
  bindRepeat,
  type ChangeDetails,
  createChange,
  definePrimitive,
  holdToRepeat,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Minus, Plus, ZoomIn, ZoomOut } from '../../../../icons';
import { buttonBaseRecipe, buttonRecipe, cn } from '../../../../recipes';

// The primitive of the "holdToRepeat" page, as the page writes it: a counter whose two buttons
// step once on a press and keep stepping while held.

type CounterReason = 'increment-press' | 'decrement-press';

interface CounterOptions {
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  /** How long a press is held before it repeats, in milliseconds. Read when a button mounts. */
  delay?: number;
  /** The time between repeats, in milliseconds. Read when a button mounts. */
  interval?: number;
  onValueChange?: (value: number, details: ChangeDetails<CounterReason>) => void;
}

interface CounterState {
  value: number;
  min: number;
  max: number;
  step: number;
}

const canStep = (state: CounterState, direction: number) =>
  direction > 0 ? state.value < state.max : state.value > state.min;

const counter = definePrimitive({
  name: 'counter',
  state: (options: CounterOptions): CounterState => ({
    value: options.value ?? options.defaultValue ?? 0,
    min: options.min ?? 0,
    max: options.max ?? 10,
    step: options.step ?? 1,
  }),
  sync: options => ({ min: options.min ?? 0, max: options.max ?? 10, step: options.step ?? 1 }),
  options: { value: 'number', delay: 'number', interval: 'number' },
  api: ctx => {
    const change = createChange(ctx);
    /** One step; `false` once a hold should stop. */
    const step = (direction: 1 | -1, event: Event) => {
      const state = ctx.store.get();
      if (!canStep(state, direction)) return false;
      const next = Math.min(state.max, Math.max(state.min, state.value + direction * state.step));
      const reason = direction > 0 ? 'increment-press' : 'decrement-press';
      change('value', next, { reason, event });
      return canStep(ctx.store.get(), direction);
    };
    const bindStepper = (el: HTMLElement, direction: 1 | -1) => {
      const { delay, interval } = ctx.options();
      return holdToRepeat(el, event => step(direction, event), { delay, interval });
    };
    return { step, bindStepper };
  },
  slots: {
    root: { role: 'group' },
    decrement: {
      role: 'button',
      focus: 'native',
      attrs: state => ({ type: 'button', 'aria-disabled': !canStep(state, -1) || undefined }),
      on: {
        // A click with no pointer press behind it, like a key's, steps once.
        click: (event, { api }) => {
          if (event.detail === 0) api.step(-1, event);
        },
      },
      bind: (el, { api }) => api.bindStepper(el, -1),
    },
    increment: {
      role: 'button',
      focus: 'native',
      attrs: state => ({ type: 'button', 'aria-disabled': !canStep(state, 1) || undefined }),
      on: {
        click: (event, { api }) => {
          if (event.detail === 0) api.step(1, event);
        },
      },
      bind: (el, { api }) => api.bindStepper(el, 1),
    },
  },
});

const Counter = createParts(counter, {
  root: 'div',
  decrement: 'button',
  increment: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Moving and resizing/holdToRepeat',
  component: Counter.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Counter.Root>;

export default meta;

const row = 'inline-flex items-center gap-8';
const stepper = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: true,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'touch-none select-none aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
);
const value = 'min-w-48 text-center text-sm font-medium text-text-primary tabular-nums';
const readout = 'mt-8 text-sm text-text-secondary tabular-nums';
const strong = 'font-medium text-text-primary';

/** Press + once: the quantity goes up by one. Hold it: after a short pause it keeps climbing until you let go, slide off the button, or it reaches 10. The minus button does the same down to 0. Tab to a button and press Enter or Space: it steps once. */
export const Quantity: StoryFn<typeof meta> = () => {
  const [quantity, setQuantity] = useState(1);
  const [steps, setSteps] = useState(0);
  const handleValueChange = (next: number) => {
    setQuantity(next);
    setSteps(count => count + 1);
  };
  return (
    <div data-testid='hold-to-repeat-quantity'>
      <Counter.Root
        aria-label='Quantity'
        value={quantity}
        min={0}
        max={10}
        onValueChange={handleValueChange}
        className={row}
      >
        <Counter.Decrement aria-label='Remove one' className={stepper}>
          <Minus />
        </Counter.Decrement>
        <span className={value}>{quantity}</span>
        <Counter.Increment aria-label='Add one' className={stepper}>
          <Plus />
        </Counter.Increment>
      </Counter.Root>
      <p className={readout}>
        Steps so far <span className={strong}>{steps}</span>
      </p>
    </div>
  );
};

/** Hold Zoom in: it waits only 200 ms, then adds 5% every 30 ms until 400%. Zoom out goes down to 25% the same way. */
export const Pace: StoryFn<typeof meta> = () => {
  const [zoom, setZoom] = useState(100);
  const handleValueChange = (next: number) => setZoom(next);
  return (
    <Counter.Root
      aria-label='Zoom'
      value={zoom}
      min={25}
      max={400}
      step={5}
      delay={200}
      interval={30}
      onValueChange={handleValueChange}
      className={row}
      data-testid='hold-to-repeat-pace'
    >
      <Counter.Decrement aria-label='Zoom out' className={stepper}>
        <ZoomOut />
      </Counter.Decrement>
      <span className={value}>{zoom}%</span>
      <Counter.Increment aria-label='Zoom in' className={stepper}>
        <ZoomIn />
      </Counter.Increment>
    </Counter.Root>
  );
};

/** `bindRepeat` on a plain button: press Zoom in or hold it, with a mouse, a finger, or Space or Enter after Tab. A held key repeats at the same pace as a pointer, and the button has `data-held` while it repeats. */
export const BindRepeat: StoryFn<typeof meta> = () => {
  const ref = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState(100);
  useEffect(() => {
    if (!ref.current) return;
    return bindRepeat(ref.current, {
      onStep: () => {
        setZoom(current => Math.min(400, current + 5));
      },
    });
  }, []);
  const handleReset = () => setZoom(100);
  return (
    <div className={row} data-testid='hold-to-repeat-bind-repeat'>
      <button
        ref={ref}
        type='button'
        aria-label='Zoom in'
        className={cn(stepper, 'data-held:bg-bg-light-primary')}
      >
        <ZoomIn />
      </button>
      <span className={value}>{zoom}%</span>
      <button
        type='button'
        className={buttonRecipe({ variant: 'ghost', color: 'neutral' })}
        onClick={handleReset}
      >
        Reset
      </button>
    </div>
  );
};
