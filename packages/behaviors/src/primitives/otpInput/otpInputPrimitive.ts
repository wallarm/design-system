// A one-time code input: N single-char cells and a hidden input holding the joined value for a form.
// Written from Zag `pin-input` 1.43.3 semantics (R128): `string[]` values, focus moved a microtask
// later and clamped to the first empty cell, a value-derived tab stop, Backspace/Delete splicing,
// an unanchored whole-string `pattern`, a paste validated whole and applied a frame later, and
// `onValueCommit` only on the transition into complete. Not copied (R129): read-only still
// editing (here it blocks typing, Backspace, Delete and paste), and a label focusing the hidden
// input (here focusing it moves focus to the tab-stop cell). No `dir` (arrows are ltr).
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { createCommit, notify } from '../../kernel/dispatch';
import { isComposing } from '../../kernel/events';
import { viewOf } from '../../kernel/narrow';
import type { ChangeDetails, ChangeSource, CommitDetails } from '../../kernel/types';
import { writeValue as writeControlValue } from '../../kernel/writeValue';

/**
 * Typing, Backspace and Delete are all `'input-change'`; `details.event` tells them apart.
 * @experimental
 */
export type OtpInputReason = 'input-change' | 'paste' | 'imperative';

/** @stable */
export interface OtpInputOptions {
  /** One string per cell; pass it with `onValueChange` to control it. */
  value?: string[];
  /** The cells at first, uncontrolled. */
  defaultValue?: string[];
  /** Called before the change; `details.cancel()` keeps the current value. */
  onValueChange?: (
    value: string[],
    details: ChangeDetails<OtpInputReason> & { valueAsString: string },
  ) => void;
  /**
   * Every cell got filled (not on mount, only on the change into complete). `reason` and `event`
   * are the change's; `'imperative'` with no event when the parent's controlled `value` filled it.
   */
  onValueCommit?: (
    value: string[],
    details: CommitDetails<OtpInputReason> & { valueAsString: string },
  ) => void;
  /** A typed or pasted string failed `type` / `pattern`; `index` is the focused cell. */
  onValueInvalid?: (
    value: string,
    details: { index: number; event?: Event; source: ChangeSource },
  ) => void;
  /** Number of cells. Default 6. */
  count?: number;
  /** Default `'numeric'`. Ignored when `pattern` is set. */
  type?: 'numeric' | 'alphanumeric' | 'alphabetic';
  /** Tested unanchored over a cell's whole string (`new RegExp(pattern)`), as Zag. */
  pattern?: string;
  /** Applied to pasted text before it is validated. */
  sanitizeValue?: (value: string) => string;
  /** Cells are `type="password"`. */
  mask?: boolean;
  /** `autocomplete="one-time-code"` and `inputmode="numeric"`. */
  otp?: boolean;
  /** Each unfocused cell's placeholder. Default `'○'`. */
  placeholder?: string;
  /** Focusing a cell selects its character. */
  selectOnFocus?: boolean;
  /** The focused cell blurs once every cell is filled. */
  blurOnComplete?: boolean;
  /** Submits the form when the value completes. */
  autoSubmit?: boolean;
  /** Focuses the first cell on mount. */
  autoFocus?: boolean;
  /** Disables every cell. */
  disabled?: boolean;
  /** The cells stay focusable, but nothing changes the value. */
  readOnly?: boolean;
  /** `required` on the hidden input. */
  required?: boolean;
  /** `aria-invalid` on the cells, `data-invalid` on the parts. */
  invalid?: boolean;
  /** The hidden input's name; Enter on a complete value submits only when set. */
  name?: string;
  /** The id of the form the hidden input belongs to, when it sits outside it. */
  form?: string;
  /** The cells' names: `inputLabel(index, count)` names each one. */
  translations?: { inputLabel?: (index: number, count: number) => string };
}

/** @experimental */
export interface OtpInputState {
  value: string[];
  /** The cell focus is on, or going to; -1 when focus is outside. */
  focusedIndex: number;
  count: number;
  type: 'numeric' | 'alphanumeric' | 'alphabetic';
  mask: boolean;
  otp: boolean;
  placeholder: string;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  invalid: boolean;
  name: string | undefined;
  form: string | undefined;
  translations: OtpInputOptions['translations'];
}

/** @experimental */
export interface OtpInputApi {
  setValue(value: string[]): void;
  /** Zag's: the char goes through the typing rule against the focused cell's char. */
  setValueAtIndex(index: number, char: string): void;
  /** Empties every cell a microtask later and focuses cell 0. */
  clearValue(): void;
  /** Focuses cell 0 (clamped to the first empty one). */
  focus(): void;
}

/** The api the slot handlers reach (the public `OtpInputApi` plus their entry points). */
export interface OtpInputInternals extends OtpInputApi {
  cells: Map<number, HTMLInputElement>;
  bindHidden(el: HTMLInputElement): () => void;
  focusCell(index: number): void;
  blurCell(event: FocusEvent): void;
  keydown(event: KeyboardEvent): void;
  beforeinput(event: InputEvent, el: HTMLInputElement): void;
  input(event: Event, el: HTMLInputElement, index: number): void;
  paste(event: ClipboardEvent): void;
  focusTabStop(): void;
}

const TYPES = {
  numeric: /^[0-9]+$/,
  alphabetic: /^[A-Za-z]+$/,
  alphanumeric: /^[a-zA-Z0-9]+$/i,
};
const isValid = (value: string, state: OtpInputState, pattern: string | undefined) =>
  pattern ? new RegExp(pattern, 'g').test(value) : TYPES[state.type].test(value);

/** Zag `fill`: exactly `count` cells, missing ones empty. */
const fill = (value: readonly string[], count: number) =>
  Array.from({ length: count || value.length }, (_, i) => value[i] || '');
const cellValues = (state: OtpInputState) => fill(state.value, state.count);
const filledOf = (value: string[]) => value.filter(char => char.trim() !== '').length;
const isComplete = (value: string[]) => filledOf(value) === value.length;
const sameValue = (a: string[], b: string[]) =>
  a.length === b.length && a.every((char, i) => char === b[i]);
/** Zag `getNextValue`: the char just typed into a cell that held `current`. */
function nextChar(current: string, typed: string) {
  let next = typed;
  if (current[0] === typed[0]) next = typed[1] ?? '';
  else if (current[0] === typed[1]) next = typed[0] ?? '';
  return next.split('').at(-1) ?? '';
}
const present = (flag: unknown) => (flag ? '' : undefined);
/**
 * Zag `setElementValue`: the property through the kernel's prototype-setter write (around React's
 * value tracker, so the dispatched `input` event reaches a React `onChange`), then the attribute.
 */
function writeValue(el: HTMLInputElement, value: string) {
  writeControlValue(el, value);
  el.setAttribute('value', value);
}

/**
 * OTP input on the Zag pin-input model; `data-slot`s are the DS's `pin-input-*`.
 * @experimental
 */
export const otpInput = definePrimitive({
  // Zag's scope name (the `file-upload` precedent), so the root's `data-slot` is the DS's.
  name: 'pin-input',
  commits: ['value'],
  state: (options: OtpInputOptions): OtpInputState => ({
    value: fill(options.value ?? options.defaultValue ?? [], options.count ?? 6),
    focusedIndex: -1,
    count: 6,
    type: 'numeric',
    mask: false,
    otp: false,
    placeholder: '○',
    disabled: false,
    readOnly: false,
    required: false,
    invalid: false,
    name: undefined,
    form: undefined,
    translations: undefined,
  }),
  sync: options => ({
    count: options.count ?? 6,
    type: options.type ?? 'numeric',
    mask: options.mask ?? false,
    otp: options.otp ?? false,
    placeholder: options.placeholder ?? '○',
    disabled: options.disabled ?? false,
    readOnly: options.readOnly ?? false,
    required: options.required ?? false,
    invalid: options.invalid ?? false,
    name: options.name,
    form: options.form,
    translations: options.translations,
  }),
  controlled: ['value'],
  options: {
    onValueCommit: 'callback',
    onValueInvalid: 'callback',
    pattern: 'string',
    sanitizeValue: 'action',
    selectOnFocus: 'boolean',
    blurOnComplete: 'boolean',
    autoSubmit: 'boolean',
    autoFocus: 'boolean',
    value: 'list',
  },
  api: (ctx): OtpInputInternals => {
    const { store, options } = ctx;
    const change = createChange(ctx);
    const commitValue = createCommit(ctx);
    const cells = new Map<number, HTMLInputElement>();
    let hidden: HTMLInputElement | null = null;
    const value = () => cellValues(store.get());
    const editable = () => !store.get().readOnly && !store.get().disabled;
    const maxFocus = (current = value()) => Math.min(filledOf(current), current.length - 1);

    /** Writes every cell's DOM value from the state: after a change, or one the parent refused. */
    const writeCells = () => {
      const current = value();
      for (const [index, el] of cells) writeValue(el, current[index] ?? '');
    };
    /** Zag's `focusedIndex` watch: a new index focuses its cell a microtask later. */
    const setFocused = (index: number, force = false) => {
      const changed = index !== store.get().focusedIndex;
      if (changed) store.set({ focusedIndex: index });
      if (index === -1 || !(changed || force)) return;
      queueMicrotask(() => cells.get(index)?.focus({ preventScroll: true }));
      if (changed && options().selectOnFocus) {
        requestAnimationFrame(() => cells.get(index)?.select());
      }
    };
    /** The last committed change's cause, for `onValueCommit`; none when the parent's value moved. */
    // ponytail: a refused controlled change leaves `last` set, so a later programmatic fill reports
    // the stale user reason; clear `last` on refusal if that matters
    let last: { reason: OtpInputReason; event?: Event } | undefined;
    const commit = (next: string[], reason: OtpInputReason, event?: Event) => {
      if (sameValue(next, value())) return true;
      last = { reason, event };
      const details = { reason, event, valueAsString: next.join('') };
      const accepted = change('value', next, details);
      writeCells();
      return accepted;
    };
    const focusedValue = () => value()[store.get().focusedIndex] ?? '';
    const invalid = (text: string, event: Event) =>
      notify(ctx, 'onValueInvalid', text, { index: store.get().focusedIndex, event });
    /** Zag `clearFocusedValue`: the focused cell's char goes, later ones shift left. */
    const spliceFocused = (reason: OtpInputReason, event?: Event) => {
      const { focusedIndex } = store.get();
      if (focusedIndex === -1) return;
      const next = [...value()];
      next.splice(focusedIndex, 1);
      next.push('');
      commit(next, reason, event);
    };
    const prev = () => setFocused(Math.max(store.get().focusedIndex - 1, 0));
    /** Zag: a filled cell is spliced, then focus steps back; an empty one steps back first. */
    const backspace = (event: Event) => {
      const filled = focusedValue() !== '';
      if (!filled) prev();
      spliceFocused('input-change', event);
      if (filled) prev();
    };
    /** Zag `setPastedValue` and `setLastValueFocusIndex`, both a frame later. */
    const pasteValue = (text: string, event?: Event) => {
      requestAnimationFrame(() => {
        const current = value();
        const { focusedIndex } = store.get();
        const start = Math.min(focusedIndex, filledOf(current));
        const left = start > 0 ? current.join('').substring(0, focusedIndex) : '';
        const right = text.substring(0, current.length - start);
        const next = fill(`${left}${right}`.split(''), current.length);
        const accepted = commit(next, 'paste', event);
        setFocused(maxFocus(accepted ? next : value()));
      });
    };
    const submit = () => hidden?.form?.requestSubmit();

    ctx.onConnect(() => {
      let shown = value().join(',');
      let complete = isComplete(value());
      if (options().autoFocus) setFocused(0);
      return store.subscribe(() => {
        const current = value();
        const joined = current.join(',');
        let cause: typeof last;
        if (joined !== shown) {
          shown = joined;
          cause = last;
          last = undefined;
          writeCells();
          if (hidden) {
            writeValue(hidden, current.join(''));
            hidden.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }
        if (isComplete(current) === complete) return;
        complete = !complete;
        if (!complete) return;
        const { reason, event } = cause ?? { reason: 'imperative' as const };
        commitValue('value', current, { valueAsString: current.join(''), reason, event });
        if (options().blurOnComplete) {
          requestAnimationFrame(() => cells.get(store.get().focusedIndex)?.blur());
        }
        if (options().autoSubmit) submit();
      });
    });

    return {
      cells,
      setValue(next) {
        commit(fill(next, store.get().count), 'imperative');
      },
      setValueAtIndex(index, char) {
        const next = [...value()];
        next[index] = nextChar(focusedValue(), char);
        commit(next, 'imperative');
      },
      clearValue() {
        const empty = fill([], store.get().count);
        queueMicrotask(() => commit(empty, 'imperative'));
        setFocused(0);
      },
      focus() {
        cells.get(0)?.focus();
      },
      focusTabStop() {
        queueMicrotask(() => cells.get(maxFocus())?.focus({ preventScroll: true }));
      },
      bindHidden(el) {
        hidden = el;
        writeValue(el, value().join(''));
        return () => {
          if (hidden === el) hidden = null;
        };
      },
      focusCell(index) {
        // In the focused state Zag also re-focuses the (clamped) cell.
        setFocused(Math.min(index, maxFocus()), store.get().focusedIndex !== -1);
      },
      blurCell(event) {
        const to = event.relatedTarget;
        if ([...cells.values()].some(el => el === to)) return;
        store.set({ focusedIndex: -1 });
      },
      keydown(event) {
        if (isComposing(event)) return;
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        const { focusedIndex } = store.get();
        const active = focusedIndex !== -1;
        const current = value();
        if (event.key.length === 1 && focusedValue() === event.key) {
          event.preventDefault();
          if (active) setFocused(Math.min(focusedIndex + 1, current.length - 1));
          return;
        }
        const keys: Record<string, () => void> = {
          Backspace() {
            if (editable()) backspace(event);
          },
          Delete() {
            if (editable() && focusedValue() !== '') spliceFocused('input-change', event);
          },
          ArrowLeft: prev,
          ArrowRight: () => setFocused(Math.min(focusedIndex + 1, maxFocus(current))),
          Enter() {
            if (isComplete(current) && options().name) submit();
          },
          Home: () => setFocused(0),
          End: () => setFocused(Math.max(filledOf(current) - 1, 0)),
        };
        const run = keys[event.key];
        if (!run) return;
        if (active) run();
        event.preventDefault();
      },
      beforeinput(event, el) {
        // What React's polyfill (Zag's source) reports: inserted text only, never a deletion.
        if (event.data == null || event.defaultPrevented) return;
        const { selectionStart, selectionEnd } = el;
        const text =
          el.value.slice(0, selectionStart ?? 0) + event.data + el.value.slice(selectionEnd ?? 0);
        if (!isValid(text, store.get(), options().pattern)) {
          if (store.get().focusedIndex !== -1) invalid(text, event);
          event.preventDefault();
        }
        if (text.length > 1) {
          try {
            el.setSelectionRange(0, 1, 'forward');
          } catch {
            // An input type without a selection.
          }
        }
      },
      input(event, el, index) {
        const { value: typed } = el;
        // An `input` event is an `InputEvent` where the browser has one.
        const { inputType }: Partial<InputEvent> = event;
        if (!editable()) {
          writeCells();
          return;
        }
        if (inputType === 'insertFromPaste') {
          el.value = typed[0] ?? '';
          return;
        }
        // An OS autofill puts the whole code in one cell.
        if (typed.length > 2) {
          pasteValue(typed, event);
          el.value = typed[0] ?? '';
          return;
        }
        const { focusedIndex } = store.get();
        if (inputType === 'deleteContentBackward') {
          if (focusedIndex !== -1) backspace(event);
          return;
        }
        if (inputType === 'deleteByCut') {
          if (focusedIndex !== -1 && focusedValue() !== '') spliceFocused('input-change', event);
          return;
        }
        if (typed === focusedValue() || focusedIndex === -1) return;
        const next = [...value()];
        next[focusedIndex] = nextChar(focusedValue(), typed);
        commit(next, 'input-change', event);
        // Zag `syncInputValue`: the cell typed into shows the state's char, accepted or not.
        writeValue(el, value()[index] ?? '');
        setFocused(Math.min(focusedIndex + 1, next.length - 1));
      },
      paste(event) {
        let text = event.clipboardData?.getData('text/plain');
        if (!text) return;
        event.preventDefault();
        if (!editable()) return;
        const sanitize = options().sanitizeValue;
        if (sanitize) text = sanitize(text);
        if (!isValid(text, store.get(), options().pattern)) {
          if (store.get().focusedIndex !== -1) invalid(text, event);
          return;
        }
        if (store.get().focusedIndex !== -1) pasteValue(text, event);
      },
    };
  },
  agent: {
    actions: {
      setValue: (api, value: string | string[]) =>
        api.setValue(typeof value === 'string' ? Array.from(value) : value),
    },
    // The code as text, as a person reads it, so a step's text isn't taken as a list of one cell.
    // After UI SDK 2b4ed26a.
    read: state => ({ value: state.value.join('') }),
    secret: true,
    commitsItself: true,
  },
  slots: {
    root: {
      attrs: state => ({
        'data-invalid': present(state.invalid),
        'data-disabled': present(state.disabled),
        'data-complete': present(isComplete(cellValues(state))),
        'data-readonly': present(state.readOnly),
      }),
    },
    control: {},
    // A run of cells (UI SDK's `group`); not `aria-hidden`: the cells inside are the real inputs.
    group: {
      attrs: state => ({
        'data-disabled': present(state.disabled),
        'data-invalid': present(state.invalid),
      }),
    },
    // Drawn between groups, out of the accessibility tree (UI SDK's `separator`).
    separator: {
      attrs: state => ({ 'aria-hidden': 'true', 'data-disabled': present(state.disabled) }),
    },
    input: {
      focus: 'native',
      props: slotProps<{ index: number }>({ index: 'number' }),
      attrs: (state, view) => {
        const { index } = view.props;
        const current = cellValues(state);
        const tabStop =
          state.focusedIndex !== -1
            ? state.focusedIndex
            : Math.min(filledOf(current), current.length - 1);
        const label = state.translations?.inputLabel ?? defaultLabel;
        return {
          id: view.id('input', String(index)),
          disabled: state.disabled || undefined,
          readOnly: state.readOnly || undefined,
          tabIndex: index === tabStop ? 0 : -1,
          'data-disabled': present(state.disabled),
          'data-complete': present(isComplete(current)),
          'data-filled': present(current[index] !== '' && current[index] !== undefined),
          'data-index': index,
          'aria-label': label(index, current.length),
          inputMode: state.otp || state.type === 'numeric' ? 'numeric' : 'text',
          'aria-invalid': state.invalid ? 'true' : undefined,
          'data-invalid': present(state.invalid),
          enterKeyHint: index === current.length - 1 ? 'done' : 'next',
          type: state.mask ? 'password' : state.type === 'numeric' ? 'tel' : 'text',
          autoCapitalize: 'none',
          autoComplete: state.otp ? 'one-time-code' : 'off',
          placeholder: state.focusedIndex === index ? '' : state.placeholder,
        };
      },
      on: {
        focus: (_event, ctx) => ctx.api.focusCell(ctx.props.index),
        blur: (event, ctx) => ctx.api.blurCell(event),
        keydown: (event, ctx) => ctx.api.keydown(event),
        input: (event, ctx) => {
          const { el } = ctx;
          if (el instanceof viewOf(el).HTMLInputElement) ctx.api.input(event, el, ctx.props.index);
        },
        paste: (event, ctx) => ctx.api.paste(event),
      },
      // Zag writes the cells' values itself (no React `value`): a refused change can be put back.
      bind: (el, ctx) => {
        const at = ctx.props.index;
        const input = el;
        if (!(input instanceof viewOf(input).HTMLInputElement)) return;
        const { cells } = ctx.api;
        cells.set(at, input);
        writeValue(input, cellValues(ctx.store.get())[at] ?? '');
        // Native: React's `onBeforeInput` is its `textInput`/`keypress` polyfill, not this event.
        const beforeinput = (event: InputEvent) => ctx.api.beforeinput(event, input);
        input.addEventListener('beforeinput', beforeinput);
        return () => {
          input.removeEventListener('beforeinput', beforeinput);
          if (cells.get(at) === input) cells.delete(at);
        };
      },
    },
    'hidden-input': {
      attrs: (state, view) => ({
        id: view.id('hidden-input'),
        type: 'text',
        'aria-hidden': 'true',
        tabIndex: -1,
        maxLength: state.count,
        name: state.name,
        form: state.form,
        required: state.required || undefined,
        readOnly: state.readOnly || undefined,
        disabled: state.disabled || undefined,
      }),
      on: {
        // A `<label for>` click lands here: send focus on to the tab-stop cell (O2, R129).
        focus: (_event, ctx) => ctx.api.focusTabStop(),
      },
      bind: (el, ctx) =>
        el instanceof viewOf(el).HTMLInputElement ? ctx.api.bindHidden(el) : undefined,
    },
  },
});

function defaultLabel(index: number, count: number) {
  return `pin code ${index + 1} of ${count}`;
}
