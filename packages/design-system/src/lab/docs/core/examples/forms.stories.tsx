import { type ChangeEvent, type InputEvent, type SubmitEvent, useState } from 'react';

import {
  afterReset,
  type ChangeDetails,
  createChange,
  createRovingFocus,
  definePrimitive,
  dispatchChange,
  hideOnLeave,
  setComponentValidity,
  slotProps,
  watchFieldsets,
  writeValue,
} from '@wallarm-org/behaviors';
import {
  createParts,
  FieldError,
  FieldLabel,
  FieldRoot,
  useFieldState,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  fieldErrorClasses,
  fieldLabelClasses,
  fieldRecipe,
  inputRecipe,
} from '../../../../recipes';

// The rating from "Build a component", made a form control: a native input part carries its
// value and its own check, a form reset puts its default back, and a disabled fieldset disables it.

type RatingReason = 'item-press' | 'list-navigation' | 'reset';

interface RatingOptions {
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  required?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<RatingReason>) => void;
}

interface RatingState {
  value: number;
  stop: string | null;
  disabled: boolean;
  fieldsetDisabled: boolean;
}

const starOf = (value: number) => (value > 0 ? String(value) : null);
const isDisabled = (state: RatingState) => state.disabled || state.fieldsetDisabled;

const rating = definePrimitive({
  name: 'rating',
  state: (options: RatingOptions): RatingState => {
    const value = options.value ?? options.defaultValue ?? 0;
    return { value, stop: starOf(value), disabled: false, fieldsetDisabled: false };
  },
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'number', disabled: 'boolean', required: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'both',
      loop: () => true,
      preferred: state => starOf(state.value),
      remember: false,
    });
    let input: HTMLInputElement | undefined;
    // The native input holds the value for the form, and the rating's own check.
    const syncInput = () => {
      if (!input) return;
      const { value } = ctx.store.get();
      writeValue(input, String(value));
      const missing = ctx.options().required && value === 0;
      setComponentValidity(input, missing ? 'Pick a rating.' : '');
    };
    return {
      roving,
      set(value: number, reason: RatingReason, event?: Event) {
        if (isDisabled(ctx.store.get()) || !roving.keys().includes(String(value))) return false;
        const done = change('value', value, { reason, event });
        if (done) dispatchChange(input);
        return done;
      },
      focusStars() {
        const [first] = roving.keys();
        if (first) roving.focus(ctx.store.get().stop ?? first);
      },
      bindRoot(el: HTMLElement) {
        const form = el.closest('form');
        const onReset = (event: Event) =>
          afterReset(event, () => {
            change('value', ctx.options().defaultValue ?? 0, { reason: 'reset', event });
            syncInput();
          });
        form?.addEventListener('reset', onReset);
        const unwatch = watchFieldsets(el, fieldsetDisabled => ctx.store.set({ fieldsetDisabled }));
        return () => {
          form?.removeEventListener('reset', onReset);
          unwatch();
        };
      },
      bindInput(el: HTMLInputElement) {
        input = el;
        syncInput();
        const unsubscribe = ctx.store.subscribe(syncInput);
        return () => {
          unsubscribe();
          input = undefined;
        };
      },
    };
  },
  slots: {
    root: {
      role: 'radiogroup',
      attrs: state => ({
        'aria-disabled': isDisabled(state) || undefined,
        'data-disabled': isDisabled(state) ? '' : undefined,
      }),
      bind: (el, ctx) => ctx.api.bindRoot(el),
    },
    star: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        disabled: isDisabled(state) || undefined,
        'aria-checked': state.value === Number(view.key),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), isDisabled(state)),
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
        ctx.api.roving.register(String(ctx.key), el, { disabled: isDisabled(ctx.store.get()) }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: isDisabled(ctx.store.get()) }),
    },
    input: {
      attrs: () => ({ tabIndex: -1, 'aria-hidden': true }),
      // A blocked submit focuses the invalid input: hand focus to the stars.
      on: { focus: (_event, ctx) => ctx.api.focusStars() },
      bind: (el, ctx) => (el instanceof HTMLInputElement ? ctx.api.bindInput(el) : undefined),
    },
  },
});

const RatingParts = createParts(rating, { root: 'div', star: 'button', input: 'input' });

/** The field's error: the browser's message for the rating's input, once a submit found it. */
function RatingError() {
  const message = useFieldState(state =>
    state.validity?.valid === false ? state.validity.message : null,
  );
  return message ? <FieldError className={fieldErrorClasses}>{message}</FieldError> : null;
}

const meta = {
  title: 'Behaviors/Examples/Core/Forms',
  component: RatingParts.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof RatingParts.Root>;

export default meta;

const STARS = ['1', '2', '3', '4', '5'];

const field = cn(fieldRecipe({ orientation: 'vertical' }), 'w-320');
const label = cn(fieldLabelClasses, 'data-disabled:opacity-50');
const ratingClasses = 'relative inline-flex items-center gap-2 data-disabled:opacity-50';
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
// Over the stars, so the browser's bubble points at them; out of sight and out of the tab order.
const hiddenInput = 'pointer-events-none absolute inset-0 size-full opacity-0';
const button = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const primary = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const form = 'flex w-480 flex-col items-start gap-16';
const fieldset = 'm-0 min-w-0 border-0 p-0';
const row = 'flex flex-wrap items-center gap-8';
const note = 'font-mono text-xs text-text-secondary';
const input = cn(inputRecipe({ error: false, size: 'default' }), 'w-320');

/** Press Submit: the rating isn't set, so the browser blocks the submit and the field shows `Pick a rating.` Click the fourth star: the error goes and the form hears `rating=4`. Press Submit: it reads `Submitted rating=4`. Press Disable the fieldset: the stars dim and ignore clicks and keys. Press Reset: the rating goes back to empty, even while disabled. */
export const Basic: StoryFn<typeof meta> = () => {
  const [locked, setLocked] = useState(false);
  const [heard, setHeard] = useState('nothing yet');
  const [submitted, setSubmitted] = useState('nothing yet');

  const handleChange = (event: ChangeEvent<HTMLFormElement>) => {
    const { target } = event;
    if (!(target instanceof HTMLInputElement)) return;
    setHeard(`${target.name}=${target.value}`);
  };
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const rating = new FormData(event.currentTarget).get('rating');
    setSubmitted(`rating=${typeof rating === 'string' ? rating : ''}`);
  };
  const handleToggleLock = () => setLocked(previous => !previous);

  return (
    <form
      data-testid='forms-basic'
      className={form}
      onChange={handleChange}
      onSubmit={handleSubmit}
    >
      <fieldset disabled={locked} className={fieldset}>
        <FieldRoot required className={field}>
          <FieldLabel className={label}>Detection accuracy</FieldLabel>
          <RatingParts.Root required className={ratingClasses} data-testid='forms-rating'>
            {STARS.map(star => (
              <RatingParts.Star
                key={star}
                value={star}
                aria-label={`${star} of 5`}
                className={starClasses}
              />
            ))}
            <RatingParts.Input name='rating' className={hiddenInput} />
          </RatingParts.Root>
          <RatingError />
        </FieldRoot>
      </fieldset>
      <div className={row}>
        <button type='submit' className={primary}>
          Submit
        </button>
        <button type='reset' className={button}>
          Reset
        </button>
        <button type='button' className={button} aria-pressed={locked} onClick={handleToggleLock}>
          Disable the fieldset
        </button>
      </div>
      <p className={note}>Form heard: {heard}</p>
      <p className={note}>Submitted: {submitted}</p>
    </form>
  );
};

/** Press Fill as typing: the field reads `api.example.com` and the log reads `input: api.example.com`. Clear the field: the log reads `input:`. Press Fill quietly: the text comes back, and the log still reads `input:`. */
export const WriteValue: StoryFn<typeof meta> = () => {
  const [target, setTarget] = useState<HTMLInputElement | null>(null);
  const [heard, setHeard] = useState('nothing yet');

  const handleInput = (event: InputEvent<HTMLInputElement>) =>
    setHeard(`input: ${event.currentTarget.value}`);
  const handleFillAsUser = () => {
    if (target) writeValue(target, 'api.example.com', { asUser: true });
  };
  const handleFillQuietly = () => {
    if (target) writeValue(target, 'api.example.com');
  };

  return (
    <div data-testid='forms-write-value' className={form}>
      <input
        ref={setTarget}
        aria-label='Domain'
        placeholder='Domain'
        className={input}
        onInput={handleInput}
      />
      <div className={row}>
        <button type='button' className={button} onClick={handleFillAsUser}>
          Fill as typing
        </button>
        <button type='button' className={button} onClick={handleFillQuietly}>
          Fill quietly
        </button>
      </div>
      <p className={note}>Heard: {heard}</p>
    </div>
  );
};

/** Type a password and press Show: it reads as plain text. Press Save: the field turns back into a password field before the form submits. Show it again and press Reset: it hides and clears. */
export const HideOnLeave: StoryFn<typeof meta> = () => {
  const [visible, setVisible] = useState(false);
  const [leave] = useState(() => (el: HTMLInputElement | null) => {
    if (el) return hideOnLeave(el, () => setVisible(false));
  });

  const handleToggle = () => setVisible(previous => !previous);
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => event.preventDefault();

  return (
    <form data-testid='forms-hide-on-leave' className={form} onSubmit={handleSubmit}>
      <input
        ref={leave}
        type={visible ? 'text' : 'password'}
        aria-label='Password'
        autoComplete='current-password'
        className={input}
      />
      <div className={row}>
        <button type='button' className={button} aria-pressed={visible} onClick={handleToggle}>
          Show
        </button>
        <button type='submit' className={primary}>
          Save
        </button>
        <button type='reset' className={button}>
          Reset
        </button>
      </div>
    </form>
  );
};
