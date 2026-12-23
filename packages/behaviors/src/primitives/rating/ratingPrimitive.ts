// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { watchFieldsets } from '../../behaviors/fields-and-forms/form';
import { VISUALLY_HIDDEN } from '../../behaviors/fields-and-forms/formControl';
import { createRovingFocus } from '../../behaviors/focus-and-keys/rovingFocus';
import { type ControllerSubscription, createController } from '../../kernel/controller';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { isPressEvent, viewOf } from '../../kernel/narrow';
import type { ChangeOptions } from '../../kernel/reasons';
import type { ChangeDetails } from '../../kernel/types';

/**
 * Why a rating's value wants to change.
 * @experimental
 */
export type RatingValueChangeReason =
  | 'item-press'
  | 'list-navigation'
  | 'reset'
  | 'restore'
  | 'imperative';

/**
 * Options for every write method on a controller.
 * @experimental
 */
export type RatingChangeOptions = ChangeOptions<RatingValueChangeReason>;

/**
 * The options `rating` takes. A component takes them as props on its root.
 * @experimental
 */
export interface RatingOptions {
  /** The score. Pass it to control the rating. `null` means no score yet. */
  value?: number | null;
  /** The score at first, when uncontrolled. A form reset returns to it. */
  defaultValue?: number | null;
  /** Runs when a user or a form reset wants to change the score. `details.reason` says why, and `details.cancel()` stops it. */
  onValueChange?: (value: number | null, details: ChangeDetails<RatingValueChangeReason>) => void;
  /** How many stars there are. Defaults to 5. */
  max?: number;
  /** The smallest change, as a fraction of a star: `0.5` makes half stars, each half its own radio. Defaults to 1. */
  step?: number;
  /** Lets a press on the checked star clear the score. */
  deselectable?: boolean;
  /** Disables every star: they can't be focused or changed, and the score isn't submitted. */
  disabled?: boolean;
  /** Shows the score as an image, named by `getValueLabel`, that can't be changed. Any score shows, like an average of 4.2. */
  readOnly?: boolean;
  /** Blocks form submission until there's a score, with the browser's own message. */
  required?: boolean;
  /** The name the score submits under. Without one, the rating submits nothing. */
  name?: string;
  /** The id of a form to belong to, when the rating isn't inside that form. */
  form?: string;
  /** Whether arrow keys wrap from the last star to the first. Defaults to `false`. */
  loop?: boolean;
  /** Names a score, for each star's radio and for a read-only rating. Defaults to "1 star", "2 stars"… */
  getValueLabel?: (value: number, max: number) => string;
}

/**
 * The rating's store, which the root's attributes and a state reader receive.
 * @experimental
 */
export interface RatingState {
  /** The score, or `null` before anyone rates. */
  value: number | null;
  /** The score a pointer previews over the stars, or `null` while none does. */
  highlighted: number | null;
  /** The radio holding the tab stop. */
  stop: string | null;
  max: number;
  step: number;
  deselectable: boolean;
  /** Its `disabled` option. */
  disabled: boolean;
  /** Disabled by a `<fieldset disabled>` around it. */
  formDisabled: boolean;
  readOnly: boolean;
  required: boolean;
  name: string | undefined;
  form: string | undefined;
  loop: boolean;
  getValueLabel: ((value: number, max: number) => string) | undefined;
}

/**
 * The state a star hands `render` functions and state-based class names.
 * @experimental
 */
export interface RatingItemState {
  /** Which star this is, from 1. */
  index: number;
  /** How much of this star the shown score covers, from 0 to 1. Also `--rating-fill`. */
  fill: number;
  /** Whether the score ends in this star. */
  checked: boolean;
  /** Whether a pointer previews a score that reaches this star. */
  highlighted: boolean;
  /** Whether the rating is disabled, by itself or by a `<fieldset>`. */
  disabled: boolean;
  /** Whether the rating only shows its score. */
  readOnly: boolean;
}

/**
 * Whether the rating is disabled, by its option or a disabled fieldset around it.
 * @experimental
 */
export const isRatingDisabled = (state: RatingState): boolean =>
  state.disabled || state.formDisabled;

const interactive = (state: RatingState) => !isRatingDisabled(state) && !state.readOnly;
const partsPerStar = (step: number) => Math.max(1, Math.round(1 / step));
const keyOf = (value: number | null) => (value === null ? null : String(value));
const defaultLabel = (value: number) => (value === 1 ? '1 star' : `${value} stars`);
const labelOf = (state: RatingState, value: number) =>
  (state.getValueLabel ?? defaultLabel)(value, state.max);

/**
 * The scores of the radios inside star `index`, lowest first: one per star, or one per part of it
 * with a `step` below 1.
 * @experimental
 */
export function ratingItemValues(index: number, step = 1): number[] {
  const parts = partsPerStar(step);
  return Array.from({ length: parts }, (_, part) =>
    Number((index - 1 + (part + 1) / parts).toFixed(4)),
  );
}

/**
 * How star `index` looks for a state: its fill (by the previewed score, else the score), whether
 * the score ends in it, and whether the preview reaches it.
 * @experimental
 */
export function ratingItemState(state: RatingState, index: number): RatingItemState {
  const shown = state.highlighted ?? state.value ?? 0;
  return {
    index,
    fill: Math.min(1, Math.max(0, Number((shown - (index - 1)).toFixed(4)))),
    checked: state.value !== null && Math.ceil(state.value) === index,
    highlighted: state.highlighted !== null && index <= Math.ceil(state.highlighted),
    disabled: isRatingDisabled(state),
    readOnly: state.readOnly,
  };
}

const settings = (options: RatingOptions) => ({
  max: options.max ?? 5,
  step: options.step ?? 1,
  deselectable: !!options.deselectable,
  disabled: !!options.disabled,
  readOnly: !!options.readOnly,
  required: !!options.required,
  name: options.name,
  form: options.form,
  loop: options.loop ?? false,
  getValueLabel: options.getValueLabel,
});

// Arrows on both axes, Left and Right swapped right to left, as native radios.
const ARROWS: Record<string, { step: 1 | -1; flips: boolean }> = {
  ArrowRight: { step: 1, flips: true },
  ArrowLeft: { step: -1, flips: true },
  ArrowDown: { step: 1, flips: false },
  ArrowUp: { step: -1, flips: false },
};

const radioProps = slotProps<{ value: string }>({ value: true });

/**
 * A star or number rating (APG radio group). A `role="radio"` button per star, or
 * per part of a star with `step` below 1, one tab stop on the checked one, arrows that move and
 * check without wrapping (`loop`), a pointer preview (`highlighted`, `data-highlighted`) and a
 * native radio per score for forms (submit, reset, `required`). Each star (`item`) carries
 * `--rating-fill` (0 to 1), `data-filled`, `data-partial` and `data-checked`. `readOnly` turns the
 * root into one `role="img"` named by `getValueLabel`, which shows any score, like an average of
 * 4.2; an `aria-label` you pass replaces that name, so put the score in it yourself. Keys: the
 * arrows (Home and End do nothing). `RatingRoot` renders its children once per star, and
 * `RatingItem` renders that star's radios and native inputs itself, with test ids keyed by star and
 * score (`{base}--item-3`, `{base}--radio-2.5`); a star of yours wraps `RatingItem` and puts its
 * icon inside. The radios take focus, so a focus ring goes on the star with
 * `has-focus-visible:`. `checkPattern(el, 'radio-group')` (and `checkComponent`'s `pattern`)
 * passes with `loop`, or with `exempt: ['wrapping around']`. A fixture lists the radios:
 * `<root aria-label="Rating"><radio value="1"></radio><radio value="2"></radio></root>`, keys
 * `['ArrowRight', 'ArrowLeft']`.
 *
 * Differs from UI SDK: written on our kernel's roving focus instead of UI SDK's radio internals,
 * the score is a number in the store rather than a radio key, no form-associated custom element
 * (`restore` stays in the reasons for parity), and no roving scope or toolbar membership.
 * @example
 * // RatingStar.tsx: one styled star; `RatingRoot` repeats it `max` times.
 * export function RatingStar({ className, ...props }: ComponentProps<typeof RatingItem>) {
 *   return (
 *     <RatingItem {...props} className={cn('relative size-24 rounded-4 has-focus-visible:ring-3', className)}>
 *       <StarIcon aria-hidden />
 *     </RatingItem>
 *   );
 * }
 *
 * <RatingRoot aria-label='Quality' defaultValue={3} data-testid='quality'>
 *   <RatingStar />
 * </RatingRoot>
 * @experimental
 */
export const rating = definePrimitive({
  name: 'rating',
  state: (options: RatingOptions): RatingState => {
    const value = options.value ?? options.defaultValue ?? null;
    return {
      value,
      highlighted: null,
      stop: keyOf(value),
      formDisabled: false,
      ...settings(options),
    };
  },
  sync: settings,
  options: {
    value: 'number',
    defaultValue: 'number',
    onValueChange: 'callback',
    max: 'number',
    step: 'number',
    deselectable: 'boolean',
    disabled: 'boolean',
    readOnly: 'boolean',
    required: 'boolean',
    name: 'string',
    form: 'string',
    loop: 'boolean',
    getValueLabel: 'value',
  },
  api: ctx => {
    const change = createChange(ctx);
    const { store } = ctx;
    // What a form reset goes back to: the first render's score (controlled or default).
    const initial = store.get().value;
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'both',
      preferred: state => keyOf(state.value),
      remember: false,
      move: (event, { from, items, rtl }) => {
        const arrow = ARROWS[event.key];
        if (!arrow || event.shiftKey) return undefined;
        const step = arrow.flips && rtl ? -arrow.step : arrow.step;
        const at = items.findIndex(item => item.key === from.key);
        let to = at + step;
        if (to < 0 || to >= items.length) {
          if (!store.get().loop) return undefined;
          to = (to + items.length) % items.length;
        }
        return items[to]?.key;
      },
    });
    const set = (value: number | null, options: RatingChangeOptions = {}) =>
      change('value', value, { reason: options.reason ?? 'imperative', event: options.event });
    const api = {
      roving,
      /** The score, or `null` before anyone rates. */
      getValue: () => store.get().value,
      /**
       * Sets the score, as a user would. Disabled and read-only ratings ignore it, and it returns
       * false for a score no star has. One close to a radio's, like 1/3 for 0.3333, is that radio's.
       */
      setValue(value: number | null, options?: RatingChangeOptions) {
        if (!interactive(store.get())) return false;
        if (value === null) return set(null, options);
        const parts = partsPerStar(store.get().step);
        const score = Number((Math.round(value * parts) / parts).toFixed(4));
        if (!(Math.abs(score - value) < 1e-4) || score < 0 || score > store.get().max) return false;
        return set(score, options);
      },
      /** Moves focus to the checked star, or the first one. */
      focus() {
        const { value, stop } = store.get();
        const key = (value === null ? null : String(value)) ?? stop ?? roving.keys()[0];
        if (key) roving.focus(key);
      },
      /** A press on the radio of `key`: checks it, or clears a deselectable rating's checked one. */
      check(key: string, options?: RatingChangeOptions) {
        const value = Number(key);
        return api.setValue(
          value === store.get().value && store.get().deselectable ? null : value,
          options,
        );
      },
      /** Previews a score under the pointer, or ends the preview with `null`. */
      highlight(value: number | null) {
        if (store.get().highlighted !== value) store.set({ highlighted: value });
      },
      /** Back to the first render's score, as a form reset does. */
      reset: () => set(initial, { reason: 'reset' }),
    };
    return api;
  },
  agent: {
    actions: { setValue: (api, value: number) => api.setValue(value) },
    closed: true,
  },
  slots: {
    root: {
      attrs: state => {
        const off = isRatingDisabled(state);
        return state.readOnly
          ? {
              role: 'img',
              'aria-label': labelOf(state, state.value ?? 0),
              'data-readonly': '',
              'data-disabled': off ? '' : undefined,
              'data-required': state.required ? '' : undefined,
            }
          : {
              role: 'radiogroup',
              'aria-required': state.required ? 'true' : undefined,
              'aria-disabled': off ? 'true' : undefined,
              'data-disabled': off ? '' : undefined,
              'data-required': state.required ? '' : undefined,
            };
      },
      on: {
        pointermove: (event, ctx) => {
          if (event.pointerType === 'touch' || !interactive(ctx.store.get())) return;
          const { target } = event;
          const radio =
            target instanceof viewOf(ctx.el).Element ? target.closest('[role="radio"]') : null;
          const key = ctx.api.roving.keyOf(radio);
          if (key !== undefined) ctx.api.highlight(Number(key));
        },
        pointerleave: (_event, ctx) => ctx.api.highlight(null),
      },
      bind: (el, ctx) => {
        const form = el.closest('form');
        const onReset = () => ctx.api.reset();
        form?.addEventListener('reset', onReset);
        const unwatch = watchFieldsets(el, formDisabled => ctx.store.set({ formDisabled }));
        return () => {
          unwatch();
          form?.removeEventListener('reset', onReset);
        };
      },
    },
    item: {
      props: slotProps<{ index: number }>({ index: 'number' }),
      state: (state, view) => ratingItemState(state, view.props.index),
      attrs: (state, view) => {
        const { fill, checked, highlighted, disabled, readOnly } = ratingItemState(
          state,
          view.props.index,
        );
        return {
          'data-filled': fill === 1 ? '' : undefined,
          'data-partial': fill > 0 && fill < 1 ? '' : undefined,
          'data-checked': checked ? '' : undefined,
          'data-highlighted': highlighted ? '' : undefined,
          'data-disabled': disabled ? '' : undefined,
          'data-readonly': readOnly ? '' : undefined,
          // An image holds nothing focusable, and its native radios still submit.
          inert: readOnly || undefined,
          style: { position: 'relative', '--rating-fill': String(fill) },
        };
      },
    },
    radio: {
      role: 'radio',
      focus: 'roving',
      props: radioProps,
      attrs: (state, view) => {
        const key = String(view.key);
        const value = Number(key);
        const off = isRatingDisabled(state);
        return {
          type: 'button',
          'aria-checked': state.value !== null && keyOf(state.value) === key ? 'true' : 'false',
          'aria-label': labelOf(state, value),
          'aria-disabled': off ? 'true' : undefined,
          tabIndex: off || state.readOnly ? -1 : view.api.roving.tabIndex(state.stop, key),
          // A read-only rating is one image, which names the score itself.
          'aria-hidden': state.readOnly ? 'true' : undefined,
        };
      },
      press: (ctx, event) => {
        event?.preventDefault();
        ctx.api.check(String(ctx.key), { reason: 'item-press', event });
      },
      on: {
        // A disabled rating's stars take no focus from a press either.
        mousedown: (event, ctx) => {
          if (isRatingDisabled(ctx.store.get())) event.preventDefault();
        },
        keydown: (event, ctx) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key === 'Enter') {
            // Enter submits the form, like on a native radio.
            event.preventDefault();
            const form = ctx.el.closest('form');
            if (!event.repeat && form) form.requestSubmit();
            return;
          }
          const from = String(ctx.key);
          const moved = ctx.api.roving.keydown(event);
          // Like native radios, moving checks the star.
          if (moved !== undefined && moved !== from && !ctx.store.get().readOnly) {
            ctx.api.setValue(Number(moved), { reason: 'list-navigation', event });
          }
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
    // A native radio per score, so the form submits, resets and validates it.
    input: {
      props: radioProps,
      attrs: (state, view) => {
        const key = String(view.key);
        const off = isRatingDisabled(state);
        return {
          type: 'radio',
          // Required radios need a group to validate as one.
          name: state.name ?? (state.required ? view.id('name') : undefined),
          value: key,
          form: state.form,
          checked: keyOf(state.value) === key,
          required: (state.required && !off) || undefined,
          disabled: off || undefined,
          'aria-hidden': 'true',
          tabIndex: -1,
          style: VISUALLY_HIDDEN,
        };
      },
      on: {
        // The browser checked it, like a label's press: the score follows. React reports a radio's
        // change on its click, which is the press; a plain `change` event carries none.
        change: (event, ctx) => {
          ctx.api.check(String(ctx.key), {
            reason: 'item-press',
            event: isPressEvent(event) ? event : undefined,
          });
        },
      },
    },
  },
});

/**
 * The rating's api, which a controller drives: `getValue`, `setValue(value, options)` and `focus`
 * (UI SDK's), with reason `imperative` by default, beside the parts' own `check`, `highlight` and
 * `reset`.
 * @experimental
 */
export type RatingApi = ReturnType<(typeof rating)['config']['api']>;

/**
 * A controller from `createRatingController()`. Pass it as the Root's `controller`.
 * @experimental
 */
export type RatingController = RatingApi & ControllerSubscription;

/**
 * Picks and inspects a rating's value from outside it. Pass it as the Root's `controller`.
 * @experimental
 */
export const createRatingController = (): RatingController => createController<RatingApi>();
