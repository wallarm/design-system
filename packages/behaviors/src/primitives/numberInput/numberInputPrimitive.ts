// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// A number input, from UI SDK `components/number-input/{number-input-api,number-input}.ts` with
// Zag's results (R68, measured in step 6c rows N1-N14): the value is the number the text reads as
// (R216, UI SDK `number-input.ts`), typing keeps the raw text, Enter and blur format it (blur also
// clamps), steps add without snapping and clamp unless `allowOverflow`, Alt steps by `smallStep`
// and Shift by `largeStep`, a hold repeats after 300 ms every 50 ms, and the caret keeps its place
// across a reformat. Not ported: the scrub area and cursor, the controller, `restore` (bfcache) and
// the per-platform `inputMode`.
import { watchFieldsets } from '../../behaviors/fields-and-forms/form';
import { holdToRepeat } from '../../behaviors/moving-and-resizing/repeat';
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import { createCommit, notify } from '../../kernel/dispatch';
import { isComposing } from '../../kernel/events';
import { viewOf } from '../../kernel/narrow';
import type { ChangeDetails, ChangeSource, CommitDetails, Store } from '../../kernel/types';
import { formatNumber, isPartialNumber, parseNumber } from '../../text/number';
import { clamp, decimalsOf, roundTo } from '../../text/numberSteps';

/** @stable */
export type NumberInputReason =
  | 'input-change'
  | 'input-commit'
  | 'step-key'
  | 'increment-press'
  | 'decrement-press'
  | 'wheel'
  | 'reset'
  | 'imperative';

/**
 * `valueAsString`: the text the input shows (raw while typing, so `1.` while the value is 1).
 * @stable
 */
export type NumberInputChangeDetails = ChangeDetails<NumberInputReason> & { valueAsString: string };

/**
 * A notification: the value is already set, so no `cancel()`.
 * @stable
 */
export interface NumberInputCommitDetails extends CommitDetails<NumberInputReason> {
  valueAsString: string;
}

/**
 * A notification: the value is already set, so no `cancel()`.
 * @experimental
 */
export interface NumberInputInvalidDetails {
  reason: 'range-overflow' | 'range-underflow';
  event?: Event;
  source: ChangeSource;
  valueAsString: string;
}

/** @stable */
export interface NumberInputFocusDetails {
  event: FocusEvent;
  source: ChangeSource;
}

/** @experimental */
export interface NumberInputOptions {
  /**
   * The number the text reads as; `null` when it is empty or a partial number (`-`). A value equal
   * to the typed text's number keeps that text (`1.`), any other reformats it.
   */
  value?: number | null;
  /** Defaults to `null` (empty). */
  defaultValue?: number | null;
  /**
   * Called before each text change, even one that keeps the number (`1` → `1.`);
   * `details.cancel()` keeps the current text.
   */
  onValueChange?: (value: number | null, details: NumberInputChangeDetails) => void;
  /** On Enter and on blur, with the value they leave (formatted, and clamped on blur). */
  onValueCommit?: (value: number | null, details: NumberInputCommitDetails) => void;
  /** When a change other than typing (or a blur that doesn't clamp) leaves the value out of range. */
  onValueInvalid?: (value: number | null, details: NumberInputInvalidDetails) => void;
  /** When the input gains or loses DOM focus. */
  onFocusChange?: (focused: boolean, details: NumberInputFocusDetails) => void;
  /** Defaults to `Number.MIN_SAFE_INTEGER`. */
  min?: number;
  /** Defaults to `Number.MAX_SAFE_INTEGER`. */
  max?: number;
  /** Defaults to 1, or 0.01 for a percent format. */
  step?: number;
  /** Shift+Arrow. Defaults to 10 steps. */
  largeStep?: number;
  /** Alt+Arrow. Defaults to a tenth of a step. */
  smallStep?: number;
  /** The wheel steps while the input has focus. */
  allowMouseWheel?: boolean;
  /** Steps and blur may leave the range; the steppers stay enabled. */
  allowOverflow?: boolean;
  /** Defaults to `!allowOverflow`. */
  clampValueOnBlur?: boolean;
  /** A stepper press focuses the input. Defaults to true. */
  focusInputOnChange?: boolean;
  /** Holding a stepper repeats. Defaults to true. */
  spinOnPress?: boolean;
  /** How the value shows in the input (`Intl.NumberFormat` options). */
  formatOptions?: Intl.NumberFormatOptions;
  /** Defaults to `en-US`. */
  locale?: string;
  /** The steppers' names. Default `increment value` / `decrease value` (Zag's). */
  translations?: { increment?: string; decrement?: string };
  /** Defaults to `decimal`. */
  inputMode?: 'decimal' | 'numeric' | 'text';
  /** Defaults to Zag's `-?[0-9]*(.[0-9]+)?`; dropped with `formatOptions`. */
  pattern?: string;
  /** The input's `name`: what a form submits it as. */
  name?: string;
  /** The id of the form the input belongs to, when it sits outside it. */
  form?: string;
  /** Disables the input and the steppers. */
  disabled?: boolean;
  /** The input stays focusable, but nothing changes the value. */
  readOnly?: boolean;
  /** `required` on the input. */
  required?: boolean;
  /** Undefined lets the range decide (out of range is invalid), as Zag. */
  invalid?: boolean;
}

/** @experimental */
export interface NumberInputState {
  /** The number `text` reads as (or the controlled value); `null` when empty or partial. */
  value: number | null;
  /** What the input shows: formatted after a step or commit, raw while typing. */
  text: string;
  focused: boolean;
  disabled: boolean;
  /** Inside a disabled `<fieldset>`. */
  fieldsetDisabled: boolean;
  readOnly: boolean;
  required: boolean;
  /** The option: undefined means out of range is invalid (see `isNumberInputInvalid`). */
  invalid: boolean | undefined;
  min: number;
  max: number;
  allowOverflow: boolean;
  formatOptions: Intl.NumberFormatOptions | undefined;
  locale: string;
  inputMode: string;
  pattern: string;
  name: string | undefined;
  form: string | undefined;
  translations: { increment?: string; decrement?: string } | undefined;
}

type Settings = Pick<NumberInputState, 'formatOptions' | 'locale'>;

const present = (flag: unknown) => (flag ? '' : undefined);

/**
 * The number a text reads as: `parseFloat` without a format (Zag), NaN when empty.
 * @experimental
 */
export const numberOf = (value: string, { formatOptions, locale }: Settings) =>
  formatOptions
    ? value === ''
      ? Number.NaN
      : parseNumber(value, locale, formatOptions)
    : Number.parseFloat(value);

/** The number a text reads as, `null` for empty or partial text (`-`, `.`). */
const parsedValue = (text: string, settings: Settings) => {
  const number = numberOf(text, settings);
  return Number.isNaN(number) ? null : number;
};

const settingsOf = (options: NumberInputOptions): Settings => ({
  formatOptions: options.formatOptions,
  locale: options.locale ?? 'en-US',
});

const textOf = (value: number, { formatOptions, locale }: Settings) =>
  Number.isNaN(value)
    ? ''
    : formatOptions
      ? formatNumber(value, locale, formatOptions)
      : String(value);

/**
 * The text a controlled `value` leaves: the text itself while it reads as that value (so typing
 * `1.` or `-` survives the round trip), else the value formatted (R216).
 */
const controlledText = (value: number | null, text: string, settings: Settings) =>
  value === parsedValue(text, settings) ? text : value === null ? '' : textOf(value, settings);

// Zag reads an empty or unparsable value as 0 for its bounds.
const orZero = (value: number | null) => (value === null || Number.isNaN(value) ? 0 : value);
const outOfRange = (value: number | null, { min, max }: NumberInputState) =>
  orZero(value) < min || orZero(value) > max;
const isOff = (state: NumberInputState) => state.disabled || state.fieldsetDisabled;
const canStep = (state: NumberInputState, direction: number) => {
  if (isOff(state) || state.readOnly) return false;
  if (state.allowOverflow) return true;
  const value = orZero(state.value);
  return direction > 0 ? value < state.max : value > state.min;
};

/**
 * Out of range is invalid unless the `invalid` option says otherwise (Zag).
 * @experimental
 */
export const isNumberInputInvalid = (state: NumberInputState) =>
  state.invalid ?? outOfRange(state.value, state);

// Adds without float noise, as Zag's `decimalOp`.
const add = (a: number, b: number) => roundTo(a + b, Math.max(decimalsOf(a), decimalsOf(b)));

interface Selection {
  start: number;
  end: number;
  text: string;
}

/**
 * Where a caret at `position` in `before` lands in `after`, a reformat of it: past the text it
 * shares with the start, else before the text it shares with the end (Zag `getNextCursorPosition`,
 * measured in N7).
 */
function caretAfter(before: string, after: string, position: number) {
  const head = before.slice(0, position);
  const tail = before.slice(position);
  let prefix = 0;
  while (prefix < Math.min(head.length, after.length) && head[prefix] === after[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < Math.min(tail.length, after.length - prefix) &&
    tail[tail.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix++;
  }
  if (head.length > 0 && prefix >= head.length) return prefix;
  if (suffix >= tail.length) return after.length - suffix;
  if (prefix > 0) return prefix;
  if (suffix > 0) return after.length - suffix;
  if (position === 0 || before.length === 0) return after.length;
  return Math.round((position / before.length) * after.length);
}

/** Writes `text` into the input, keeping the caret (and a selection) where it was in the text. */
function writeText(el: HTMLInputElement, text: string, selection?: Selection) {
  const focused = el.ownerDocument.activeElement === el;
  const kept =
    selection ??
    (focused
      ? { start: el.selectionStart ?? 0, end: el.selectionEnd ?? 0, text: el.value }
      : undefined);
  if (el.value === text) return;
  el.value = text;
  if (!focused) return;
  if (!kept) {
    el.setSelectionRange(text.length, text.length);
    return;
  }
  const start = Math.min(caretAfter(kept.text, text, kept.start), text.length);
  const end = kept.start === kept.end ? start : caretAfter(kept.text, text, kept.end);
  el.setSelectionRange(start, Math.max(start, Math.min(end, text.length)));
}

const selectionOf = (el: HTMLInputElement): Selection => ({
  start: el.selectionStart ?? el.value.length,
  end: el.selectionEnd ?? el.value.length,
  text: el.value,
});

function triggerAttrs(state: NumberInputState, id: (slot: string) => string, direction: 1 | -1) {
  const name = direction > 0 ? 'increment' : 'decrement';
  const off = !canStep(state, direction);
  return {
    type: 'button',
    id: id(`${name}-trigger`),
    tabIndex: -1,
    'aria-label':
      state.translations?.[name] ?? (direction > 0 ? 'increment value' : 'decrease value'),
    'aria-controls': id('input'),
    disabled: off || undefined,
    'data-disabled': present(off),
  };
}

// The native input the `input` slot renders on.
const nativeInput = (el: HTMLElement) =>
  el instanceof viewOf(el).HTMLInputElement ? el : undefined;

/**
 * Number input (APG spinbutton): a text `input role=spinbutton` with two steppers that aren't Tab
 * stops. Arrows step, Home/End go to the bounds, Enter formats, blur formats and clamps.
 * @experimental
 */
export const numberInput = definePrimitive({
  name: 'number-input',
  commits: ['value'],
  state: (options: NumberInputOptions): NumberInputState => {
    const first = options.value !== undefined ? options.value : options.defaultValue;
    const text = first == null ? '' : textOf(first, settingsOf(options));
    return {
      value: parsedValue(text, settingsOf(options)),
      text,
      focused: false,
      disabled: false,
      fieldsetDisabled: false,
      readOnly: false,
      required: false,
      invalid: undefined,
      min: Number.MIN_SAFE_INTEGER,
      max: Number.MAX_SAFE_INTEGER,
      allowOverflow: false,
      formatOptions: undefined,
      locale: 'en-US',
      inputMode: 'decimal',
      pattern: '-?[0-9]*(.[0-9]+)?',
      name: undefined,
      form: undefined,
      translations: undefined,
    };
  },
  sync: (options, stored) => ({
    ...(options.value !== undefined && {
      text: controlledText(options.value, stored.text, settingsOf(options)),
    }),
    disabled: options.disabled ?? false,
    readOnly: options.readOnly ?? false,
    required: options.required ?? false,
    invalid: options.invalid,
    min: options.min ?? Number.MIN_SAFE_INTEGER,
    max: options.max ?? Number.MAX_SAFE_INTEGER,
    allowOverflow: options.allowOverflow ?? false,
    formatOptions: options.formatOptions,
    locale: options.locale ?? 'en-US',
    inputMode: options.inputMode ?? 'decimal',
    pattern: options.pattern ?? '-?[0-9]*(.[0-9]+)?',
    name: options.name,
    form: options.form,
    translations: options.translations,
  }),
  controlled: ['value'],
  options: {
    onValueCommit: 'callback',
    onValueInvalid: 'callback',
    onFocusChange: 'callback',
    step: 'number',
    largeStep: 'number',
    smallStep: 'number',
    allowMouseWheel: 'boolean',
    clampValueOnBlur: 'boolean',
    focusInputOnChange: 'boolean',
    spinOnPress: 'boolean',
    value: 'number',
  },
  api: ctx => {
    const { store, options } = ctx;
    const change = createChange(ctx);
    const commitValue = createCommit(ctx);
    // What a form reset goes back to: the first render's text (controlled or default), as Zag.
    const initial = store.get().text;
    // The last text that read as a number (or was empty): what unparsable text reverts to.
    let settled = initial;
    let input: HTMLInputElement | null = null;
    // The last change was typing: the input shows the value as typed, not formatted (Zag).
    let raw = false;
    // The text came from a value (the first render, a reset or a new controlled value), not from
    // typing, a step or a commit. Zag keeps such a value as given (`99.99`) until a commit formats
    // it (`$99.99`) and reports that as a change, so the first commit of a formatted value asks too.
    let seeded = true;
    // The text this api last wrote: a different one after new options came from a controlled value.
    let written = initial;
    ctx.onConnect(() =>
      ctx.onOptions(() => {
        const { text } = store.get();
        if (text !== written) seeded = true;
        written = text;
      }),
    );

    const steps = () => {
      const { step, largeStep, smallStep, formatOptions } = options();
      const base = step ?? (formatOptions?.style === 'percent' ? 0.01 : 1);
      return { step: base, largeStep: largeStep ?? base * 10, smallStep: smallStep ?? base / 10 };
    };
    const asNumber = (value: string) => numberOf(value, store.get());
    const format = (value: number) => textOf(value, store.get());

    const parsedText = (text: string) => parsedValue(text, store.get());
    /** A formatted text Zag would hold unformatted while it came from a value (`seeded`). */
    const unformatted = (text: string) => {
      const { formatOptions } = store.get();
      const value = parsedText(text);
      return Boolean(formatOptions) && value !== null && String(value) !== text;
    };

    const invalidCheck = (text: string, event?: Event) => {
      const state = store.get();
      const number = asNumber(text);
      if (!outOfRange(number, state)) return;
      notify(ctx, 'onValueInvalid', parsedText(text), {
        reason: orZero(number) > state.max ? 'range-overflow' : 'range-underflow',
        event,
        valueAsString: text,
      });
    };
    /**
     * Changes the text and its number; a change other than typing that leaves the range reports it
     * invalid. A new text asks even when the number stays (`1` → `1.`), as the string value did.
     */
    const set = (text: string, reason: NumberInputReason, event?: Event, force = false) => {
      const before = store.get();
      const wasOut = outOfRange(before.value, before);
      const details = { reason, event, valueAsString: text };
      raw = reason === 'input-change';
      const done = change('value', parsedText(text), details, force || text !== before.text);
      if (!done) return false;
      seeded = reason === 'reset';
      store.set({ text });
      written = text;
      if (text === '' || !Number.isNaN(asNumber(text))) settled = text;
      if (reason !== 'input-change' && !wasOut) invalidCheck(text, event);
      return true;
    };
    /** Shows the text as typed after typing, else the value formatted (a controlled one's). */
    const show = (selection?: Selection) => {
      if (!input) return;
      const { text, value } = store.get();
      writeText(input, raw ? text : format(value ?? Number.NaN), selection);
    };

    // A key or the wheel steps and clamps even at a bound (Zag); only the steppers go off there.
    const stepBy = (direction: number, by: number, reason: NumberInputReason, event?: Event) => {
      const state = store.get();
      if (isOff(state) || state.readOnly) return false;
      const from = orZero(state.value);
      let next = add(from, direction * by);
      if (!state.allowOverflow) next = clamp(next, state.min, state.max);
      set(format(next), reason, event);
      show();
      return true;
    };
    // `blur` is the focus event when the input lost focus.
    const commit = (event: Event | undefined, blur?: FocusEvent, selection?: Selection) => {
      // A typed text a controlled parent ignored (no re-render, so no `sync`) goes back to its value.
      if (options().value !== undefined) {
        const { value, text } = store.get();
        store.set({ text: controlledText(value, text, store.get()) });
      }
      const state = store.get();
      let number = asNumber(state.text);
      // Text that isn't a number goes back to the last value that was (UI SDK; Zag empties it).
      if (state.text.trim() !== '' && Number.isNaN(number)) number = asNumber(settled);
      const { clampValueOnBlur = !state.allowOverflow } = options();
      const clamps =
        !!blur && clampValueOnBlur && !Number.isNaN(number) && outOfRange(number, state);
      const text = format(clamps ? clamp(orZero(number), state.min, state.max) : number);
      // A commit ends typing even when the text stays, so later values show formatted (Zag).
      raw = false;
      if (text !== state.text || (seeded && unformatted(text))) {
        set(text, 'input-commit', event, true);
      }
      show(selection);
      if (blur) notify(ctx, 'onFocusChange', false, { event: blur });
      if (blur && !clamps && outOfRange(asNumber(text), state)) invalidCheck(text, event);
      // A controlled value arrives after this event, so its commit reports the text just asked
      // for; an uncontrolled one reports what the store holds, the value an `onValueChange` handler
      // replaced it with included (UI SDK 0e710429).
      const committed = options().value === undefined ? store.get().text : text;
      commitValue('value', parsedText(committed), {
        reason: 'input-commit',
        event,
        valueAsString: committed,
      });
    };

    return {
      /** Steps by `step`, as a stepper press does (no hold). */
      increment: (event?: Event) => stepBy(1, steps().step, 'imperative', event),
      decrement: (event?: Event) => stepBy(-1, steps().step, 'imperative', event),
      /** Sets the value from a number or text, clamped unless `allowOverflow`, and formatted. */
      setValue(value: number | string, event?: Event) {
        const state = store.get();
        let number = typeof value === 'number' ? value : asNumber(value);
        if (!state.allowOverflow && !Number.isNaN(number)) {
          number = clamp(number, state.min, state.max);
        }
        set(format(number), 'imperative', event);
        show();
      },
      focus: () => input?.focus(),

      bindInput(el: HTMLInputElement) {
        input = el;
        // The first text is the attribute a form reset goes back to, as Ark's `defaultValue`.
        el.defaultValue = format(asNumber(initial));
        el.value = format(asNumber(store.get().text));
        // Zag's later `value` write leaves the caret at the end, where a label click then focuses (N14).
        el.setSelectionRange(el.value.length, el.value.length);
        let shown = store.get();
        const unsubscribe = store.subscribe(() => {
          const state = store.get();
          const reformat =
            state.locale !== shown.locale ||
            JSON.stringify(state.formatOptions) !== JSON.stringify(shown.formatOptions);
          // While typing, the input already shows the typed text: only a value from outside (text
          // and value at once) is written. A typed text a controlled parent ignores stays until a
          // commit, as the string value's DOM did (N11).
          const moved = state.value !== shown.value;
          const retyped = state.text !== shown.text;
          const changed = raw ? retyped && moved : retyped || moved;
          shown = state;
          // A value from outside (controlled) is what unparsable text goes back to, as a typed one.
          if (state.text === '' || !Number.isNaN(asNumber(state.text))) settled = state.text;
          if (changed || reformat) show();
        });
        const onBeforeInput = (event: InputEvent) => {
          if (isComposing(event) || !event.inputType.startsWith('insert')) return;
          const data = event.data ?? event.dataTransfer?.getData('text/plain') ?? null;
          if (data === null) return;
          const start = el.selectionStart ?? el.value.length;
          const end = el.selectionEnd ?? start;
          const next = el.value.slice(0, start) + data + el.value.slice(end);
          const { locale, formatOptions } = store.get();
          if (!isPartialNumber(next, locale, formatOptions)) event.preventDefault();
        };
        const onWheel = (event: WheelEvent) => {
          const state = store.get();
          if (!options().allowMouseWheel || el.ownerDocument.activeElement !== el) return;
          if (state.readOnly || event.deltaY === 0) return;
          event.preventDefault();
          const direction = event.deltaY < 0 ? 1 : -1;
          stepBy(direction, steps().step, 'wheel', event);
        };
        const onReset = (event: Event) => {
          set(initial, 'reset', event, !seeded && unformatted(initial));
          show();
        };
        const { form } = el;
        el.addEventListener('beforeinput', onBeforeInput);
        el.addEventListener('wheel', onWheel, { passive: false });
        form?.addEventListener('reset', onReset);
        const unwatchFieldsets = watchFieldsets(el, fieldsetDisabled =>
          store.set({ fieldsetDisabled }),
        );
        return () => {
          unsubscribe();
          unwatchFieldsets();
          store.set({ fieldsetDisabled: false });
          el.removeEventListener('beforeinput', onBeforeInput);
          el.removeEventListener('wheel', onWheel);
          form?.removeEventListener('reset', onReset);
          if (input === el) input = null;
        };
      },
      typed: (el: HTMLInputElement, event: Event) => set(el.value, 'input-change', event),
      keydown(event: KeyboardEvent, el: HTMLInputElement) {
        const state = store.get();
        if (event.defaultPrevented || state.readOnly || isComposing(event)) return;
        const modified = event.ctrlKey || event.metaKey || event.altKey;
        const { step, largeStep, smallStep } = steps();
        switch (event.key) {
          case 'ArrowUp':
          case 'ArrowDown': {
            event.preventDefault();
            const by = event.altKey ? smallStep : event.shiftKey ? largeStep : step;
            stepBy(event.key === 'ArrowUp' ? 1 : -1, by, 'step-key', event);
            return;
          }
          case 'Home':
          case 'End':
            if (modified) return;
            event.preventDefault();
            set(format(event.key === 'Home' ? state.min : state.max), 'step-key', event);
            show();
            return;
          case 'Enter':
            commit(event, undefined, selectionOf(el));
            return;
          default:
          // Page Up/Down and the rest are left to the input (N1).
        }
      },
      focusChange(focused: boolean, event: FocusEvent) {
        store.set({ focused });
        if (focused) notify(ctx, 'onFocusChange', true, { event });
        else commit(event, event);
      },
      spin,
      /**
       * A stepper: a mouse press keeps focus where it is and focuses the input first (Zag), then
       * steps and repeats while held.
       */
      bindTrigger(el: HTMLElement, direction: number) {
        const onDown = (event: PointerEvent) => {
          if (event.button !== 0 || !canStep(store.get(), direction)) return;
          if (event.pointerType === 'mouse') event.preventDefault();
          const focus = options().focusInputOnChange ?? true;
          if (
            focus &&
            event.pointerType !== 'touch' &&
            input?.ownerDocument.activeElement !== input
          ) {
            input?.focus({ preventScroll: true });
          }
        };
        // Registered first, so the input has focus before the first step.
        el.addEventListener('pointerdown', onDown);
        const unhold = holdToRepeat(el, event => spin(direction, event), {
          delay: 300,
          interval: 50,
        });
        return () => {
          el.removeEventListener('pointerdown', onDown);
          unhold();
        };
      },
    };

    /** One stepper step; false once a hold should stop (at a bound, or without `spinOnPress`). */
    function spin(direction: number, event: Event) {
      const reason = direction > 0 ? 'increment-press' : 'decrement-press';
      if (!canStep(store.get(), direction) || !stepBy(direction, steps().step, reason, event)) {
        return false;
      }
      return (options().spinOnPress ?? true) && canStep(store.get(), direction);
    }
  },
  agent: { actions: { setValue: (api, value: number | string) => api.setValue(value) } },
  slots: {
    root: {
      attrs: state => ({
        'data-disabled': present(isOff(state)),
        'data-focus': present(state.focused),
        'data-invalid': present(isNumberInputInvalid(state)),
      }),
    },
    control: {
      role: 'group',
      attrs: state => ({
        'aria-disabled': isOff(state),
        'data-disabled': present(isOff(state)),
        'data-focus': present(state.focused),
        'data-invalid': present(isNumberInputInvalid(state)),
        // Zag's group takes it too (DS WithError).
        'aria-invalid': isNumberInputInvalid(state) ? 'true' : undefined,
      }),
    },
    input: {
      role: 'spinbutton',
      focus: 'native',
      attrs: (state, view) => {
        const now = state.value;
        const invalid = isNumberInputInvalid(state);
        return {
          id: view.id('input'),
          type: 'text',
          inputMode: state.inputMode,
          pattern: state.formatOptions ? undefined : state.pattern,
          'aria-roledescription': 'numberfield',
          'aria-valuemin': state.min,
          'aria-valuemax': state.max,
          'aria-valuenow': now ?? undefined,
          autoComplete: 'off',
          autoCorrect: 'off',
          spellCheck: 'false',
          name: state.name,
          form: state.form,
          disabled: isOff(state) || undefined,
          readOnly: state.readOnly || undefined,
          required: state.required || undefined,
          'aria-invalid': invalid ? 'true' : undefined,
          'data-invalid': present(invalid),
          'data-disabled': present(isOff(state)),
        };
      },
      on: {
        input: (event, ctx) => {
          const input = nativeInput(ctx.el);
          if (input) ctx.api.typed(input, event);
        },
        keydown: (event, ctx) => {
          const input = nativeInput(ctx.el);
          if (input) ctx.api.keydown(event, input);
        },
        focus: (event, ctx) => ctx.api.focusChange(true, event),
        blur: (event, ctx) => ctx.api.focusChange(false, event),
      },
      bind: (el, ctx) => {
        const input = nativeInput(el);
        return input && ctx.api.bindInput(input);
      },
    },
    'increment-trigger': {
      attrs: (state, view) => triggerAttrs(state, view.id, 1),
      on: {
        // A click with no pointer press behind it (a key, a screen reader) steps once.
        click: (event, ctx) => {
          if (event.detail === 0) ctx.api.spin(1, event);
        },
      },
      bind: (el, ctx) => ctx.api.bindTrigger(el, 1),
    },
    'decrement-trigger': {
      attrs: (state, view) => triggerAttrs(state, view.id, -1),
      on: {
        click: (event, ctx) => {
          if (event.detail === 0) ctx.api.spin(-1, event);
        },
      },
      bind: (el, ctx) => ctx.api.bindTrigger(el, -1),
    },
  },
});
