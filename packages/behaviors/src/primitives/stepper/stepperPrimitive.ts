import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';

/** @experimental */
export type StepperReason = 'item-press' | 'previous-press' | 'next-press' | 'imperative';

/** @stable */
export interface StepperOptions {
  /** How many steps there are. */
  count: number;
  /** The current step, from 0. */
  step?: number;
  /** Defaults to 0. */
  defaultStep?: number;
  /** Called before the step changes; `details.cancel()` keeps it. */
  onStepChange?: (step: number, details: ChangeDetails<StepperReason>) => void;
}

/** @experimental */
export interface StepperState {
  /** As set: a `count` shrink keeps it (Zag); every read clamps it with `clampStep`. */
  step: number;
  count: number;
}

/** @experimental */
export interface StepperApi {
  /** The shown step: `clampStep(step, count)`. */
  current(): number;
  /** Changes to `step` when it is within `[0, count - 1]`; returns whether it is now in effect. */
  setStep(step: number, reason?: StepperReason, event?: Event): boolean;
  next(event?: Event): void;
  previous(event?: Event): void;
  /** Back to step 0. */
  reset(): void;
}

/**
 * The step shown for `step` among `count` steps: within `[0, count - 1]`.
 * @stable
 */
export const clampStep = (step: number, count: number) =>
  Math.min(Math.max(step, 0), Math.max(count - 1, 0));

const present = (flag: boolean) => (flag ? '' : undefined);
const index = slotProps<{ index: number }>({ index: 'number' });
const horizontal = { 'data-orientation': 'horizontal' } as const;

/**
 * Stepper (as Zag `steps`, with the DS's changes): native button triggers, each a tab stop with
 * `aria-current="step"` on the shown step, and Previous/Next natively disabled at the ends. There is no
 * keyboard model. The step is stored raw and clamped on read, so after a `count` shrink a press on
 * the shown step still changes it (Zag's quirk).
 * @experimental
 */
export const stepper = definePrimitive({
  name: 'stepper',
  state: (options: StepperOptions): StepperState => ({
    step: options.step ?? options.defaultStep ?? 0,
    count: options.count,
  }),
  sync: options => ({ count: options.count }),
  controlled: ['step'],
  options: { step: 'number' },
  api: (ctx): StepperApi => {
    const change = createChange(ctx);
    const { store } = ctx;
    const current = () => clampStep(store.get().step, store.get().count);
    const setStep = (step: number, reason: StepperReason = 'imperative', event?: Event) => {
      if (step < 0 || step > store.get().count - 1) return false;
      return change('step', step, { reason, event });
    };
    return {
      current,
      setStep,
      next: event => {
        setStep(current() + 1, 'next-press', event);
      },
      previous: event => {
        setStep(current() - 1, 'previous-press', event);
      },
      reset: () => {
        setStep(0);
      },
    };
  },
  agent: {
    actions: {
      setStep: (api, step: number) => api.setStep(step, 'imperative'),
      next: api => api.next(),
      previous: api => api.previous(),
    },
  },
  slots: {
    root: { attrs: () => horizontal },
    list: { attrs: () => horizontal },
    item: { props: index, attrs: () => horizontal },
    trigger: {
      focus: 'native',
      props: index,
      attrs: (state, { props, api }) => ({
        ...horizontal,
        type: 'button',
        tabIndex: 0,
        'aria-current': props.index === api.current() ? 'step' : undefined,
        // The raw step, as Zag's (the DS keeps it).
        'data-state': props.index === state.step ? 'open' : 'closed',
      }),
      press: (ctx, event) => {
        ctx.api.setStep(ctx.props.index, 'item-press', event);
      },
    },
    indicator: { props: index, attrs: () => ({ 'aria-hidden': 'true' }) },
    separator: {
      props: index,
      present: (state, { props }) => props.index < state.count - 1,
      attrs: () => ({ ...horizontal, 'aria-hidden': 'true' }),
    },
    content: {
      role: 'group',
      props: index,
      attrs: (_state, { props, api }) => {
        const shown = props.index === api.current();
        return {
          ...horizontal,
          hidden: shown ? undefined : true,
          'data-state': shown ? 'open' : 'closed',
        };
      },
    },
    // `undefined` off the bound, so a consumer's or a child's `disabled` stands there (as the DS).
    previous: {
      attrs: (_state, { api }) => {
        const first = api.current() === 0;
        return { type: 'button', disabled: first || undefined, 'data-disabled': present(first) };
      },
      press: (ctx, event) => ctx.api.previous(event),
    },
    next: {
      attrs: (state, { api }) => {
        const last = api.current() >= state.count - 1;
        return { type: 'button', disabled: last || undefined, 'data-disabled': present(last) };
      },
      press: (ctx, event) => ctx.api.next(event),
    },
  },
});
