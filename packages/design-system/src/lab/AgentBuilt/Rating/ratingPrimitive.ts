import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';

export type RatingReason = 'item-press' | 'list-navigation';

export interface RatingOptions {
  /** The rating, from the first star's step to the last star; 0 for none. */
  value?: number | undefined;
  defaultValue?: number | undefined;
  disabled?: boolean | undefined;
  /** Shows the value and keeps it focusable, but no one can change it. */
  readOnly?: boolean | undefined;
  /** Rates in halves: the start half of a star, and arrows step by 0.5. */
  allowHalf?: boolean | undefined;
  onValueChange?: ((value: number, details: ChangeDetails<RatingReason>) => void) | undefined;
}

export interface RatingState {
  value: number;
  /** The star holding the tab stop. */
  stop: string | null;
  /** The value the pointer previews, shown instead of `value` while it rests on a star. */
  hover: number | null;
  disabled: boolean;
  readOnly: boolean;
  allowHalf: boolean;
}

const starOf = (value: number) => (value > 0 ? String(Math.ceil(value)) : null);

const ARROWS: Record<string, { step: 1 | -1; flips: boolean }> = {
  ArrowRight: { step: 1, flips: true },
  ArrowLeft: { step: -1, flips: true },
  ArrowUp: { step: -1, flips: false },
  ArrowDown: { step: 1, flips: false },
};

/** A star rating: an APG radio group of stars, one tab stop, selection follows focus. */
export const rating = definePrimitive({
  name: 'rating',
  state: (options: RatingOptions): RatingState => {
    const value = options.value ?? options.defaultValue ?? 0;
    return {
      value,
      stop: starOf(value),
      hover: null,
      disabled: false,
      readOnly: false,
      allowHalf: false,
    };
  },
  sync: options => ({
    disabled: options.disabled ?? false,
    readOnly: options.readOnly ?? false,
    allowHalf: options.allowHalf ?? false,
  }),
  options: { value: 'number', disabled: 'boolean', readOnly: 'boolean', allowHalf: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const step = () => (ctx.store.get().allowHalf ? 0.5 : 1);
    // The value the last arrow asked for: in halves, two values share one star.
    let next = 0;
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      loop: () => true,
      preferred: state => starOf(state.value),
      remember: false, // Tab comes back to the checked star
      move: (event, { from, rtl }) => {
        const unit = step();
        const top = Math.max(0, ...roving.keys().map(Number));
        const star = Number(from.key);
        const { value } = ctx.store.get();
        const at = Math.ceil(value) === star ? value : star;
        const arrow = ARROWS[event.key];
        let to: number;
        if (event.key === 'Home') to = unit;
        else if (event.key === 'End') to = top;
        else if (arrow) {
          to = at + arrow.step * (arrow.flips && rtl ? -unit : unit);
          if (to > top) to = unit;
          if (to < unit) to = top;
        } else return;
        next = to;
        return String(Math.ceil(to));
      },
    });
    const valid = (value: number) =>
      value > 0 && value % step() === 0 && roving.keys().includes(String(Math.ceil(value)));
    const pointed = (el: HTMLElement, star: number, clientX: number) => {
      if (!ctx.store.get().allowHalf) return star;
      const box = el.getBoundingClientRect();
      const middle = box.left + box.width / 2;
      const rtl = getComputedStyle(el).direction === 'rtl';
      return (rtl ? clientX > middle : clientX < middle) ? star - 0.5 : star;
    };
    return {
      roving,
      pointed,
      arrowed: () => next,
      // An agent may send any number: only a step of an enabled star is a rating.
      set: (value: number, reason: RatingReason = 'item-press', event?: Event) => {
        const { readOnly, disabled } = ctx.store.get();
        return !readOnly && !disabled && valid(value) && change('value', value, { reason, event });
      },
    };
  },
  agent: { actions: { setValue: (api, value: number) => api.set(value) } },
  slots: {
    root: {
      role: 'radiogroup',
      attrs: state => ({
        'aria-disabled': state.disabled || undefined,
        'aria-readonly': state.readOnly || undefined,
        'data-disabled': state.disabled ? '' : undefined,
        'data-readonly': state.readOnly ? '' : undefined,
        'data-hovering': state.hover === null ? undefined : '',
      }),
      on: {
        pointerleave: (_event, ctx) => {
          if (ctx.store.get().hover !== null) ctx.store.set({ hover: null });
        },
      },
    },
    star: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const star = Number(view.key);
        const shown = state.hover ?? state.value;
        return {
          type: 'button',
          disabled: state.disabled || undefined,
          'aria-checked': Math.ceil(state.value) === star,
          tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), state.disabled),
          'data-state': shown >= star ? 'on' : shown >= star - 0.5 ? 'half' : 'off',
          'data-readonly': state.readOnly ? '' : undefined,
        };
      },
      press: (ctx, event) => {
        const star = Number(ctx.key);
        // A click from Enter or Space has detail 0 and no pointer position.
        const value =
          event instanceof MouseEvent && event.detail > 0
            ? ctx.api.pointed(ctx.el, star, event.clientX)
            : star;
        ctx.api.set(value, 'item-press', event);
      },
      on: {
        keydown: (event, ctx) => {
          if (ctx.api.roving.keydown(event)) {
            ctx.api.set(ctx.api.arrowed(), 'list-navigation', event);
          }
        },
        pointermove: (event, ctx) => {
          const { readOnly, disabled, hover } = ctx.store.get();
          if (readOnly || disabled || event.pointerType === 'touch') return;
          const value = ctx.api.pointed(ctx.el, Number(ctx.key), event.clientX);
          if (value !== hover) ctx.store.set({ hover: value });
        },
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, { disabled: ctx.store.get().disabled }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: ctx.store.get().disabled }),
    },
  },
});
