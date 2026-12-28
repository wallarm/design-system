// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// What every native text field shares: Input, Textarea and the control of a composite like
// PasswordInput. It reports changes with reasons, follows writes, resets and controlled values, and
// marks whether it's filled. Ours: `setValue` keeps `nativeField`'s rule (R265): in the field that
// has focus it is one native edit the person can undo; elsewhere it writes as typing would. The
// reason type lives in `kernel/reasons`.
import { isComposing } from '../../kernel/events';
import { viewOf } from '../../kernel/narrow';
import type { ChangeOptions, InputValueChangeReason } from '../../kernel/reasons';
import type { ChangeDetails, PrimitiveContext, Store } from '../../kernel/types';
import { type TextControl, writeValue } from '../../kernel/writeValue';
import { insertText } from '../../text/caret';
import { afterReset } from './form';
import { pageDocument, watchValue } from './value';

/**
 * The options every text field takes.
 * @stable
 */
export interface TextFieldOptions {
  /** The value, for a controlled field. */
  value?: string;
  /** The value it starts with. A form reset returns here. */
  defaultValue?: string;
  /**
   * Called when the value changes: typing (`"input-change"`), a Clear part (`"clear-press"`), a
   * form reset (`"reset"`) or a controller (`"imperative"`). `details.cancel()` keeps the value as
   * it was.
   */
  onValueChange?: (value: string, details: ChangeDetails<InputValueChangeReason>) => void;
}

/**
 * A text field's state: its value, which changes on every keystroke and renders nothing, and
 * whether it's filled, which renders.
 * @stable
 */
export interface TextState {
  value: string;
  filled: boolean;
}

/** What a Clear part empties: a field of ours, which reports the reason `"clear-press"`. */
interface ClearTarget {
  internal: { clearPress: (event?: Event) => boolean };
}

/**
 * The api of each bound text field, so a Clear part in its group reaches it.
 * @experimental
 */
export const textFields = new WeakMap<TextControl, ClearTarget>();

/**
 * A text field's first state, from its options.
 * @experimental
 */
export const initialText = (options: TextFieldOptions): TextState => {
  const value = options.value ?? options.defaultValue ?? '';
  return { value, filled: value !== '' };
};

/**
 * What a controlled `value` imposes on the state.
 * @experimental
 */
export const syncText = (options: TextFieldOptions): Partial<TextState> =>
  options.value === undefined ? {} : { value: options.value, filled: options.value !== '' };

// Whether `value` can go in as one native edit, which Cmd+Z undoes: only in the field that already
// has focus, so the person's focus stays theirs (R265, as `nativeField`).
const editable = (el: TextControl, value: string, root = el.getRootNode()) =>
  'activeElement' in root &&
  root.activeElement === el &&
  el.selectionStart !== null &&
  // oxlint-disable-next-line typescript/no-deprecated -- only execCommand's edit joins the native undo stack; no API replaces it
  typeof el.ownerDocument.execCommand === 'function' &&
  (el.maxLength < 0 || value.length <= el.maxLength);

type Change = (
  key: 'value',
  value: string,
  details: { reason: InputValueChangeReason; event?: Event | undefined },
) => boolean;

/**
 * The value api of a text field whose element fills `slot`: `getValue`, `setValue`, `clear`,
 * `focus` and the `internal` bind. A composite's own context fits, since its state and options
 * extend the text field's.
 * @experimental
 */
export function textFieldApi<O extends TextFieldOptions, S extends TextState>(
  ctx: Pick<PrimitiveContext<O, S>, 'store' | 'options' | 'parts'>,
  change: Change,
  slot: string,
) {
  const { options } = ctx;
  const store: Store<TextState> = ctx.store;
  // Upstream `element(slot)`: the bound element of the slot.
  const control = (): TextControl | undefined => {
    for (const part of ctx.parts()) {
      const { el } = part;
      const view = viewOf(el);
      if (part.slot !== slot || !el.isConnected) continue;
      if (el instanceof view.HTMLInputElement || el instanceof view.HTMLTextAreaElement) return el;
    }
    return undefined;
  };
  const isControlled = () => options().value !== undefined;
  // Set while this field writes its own value, so its `input` listener skips it.
  let writing = false;

  const read = (value: string) => store.set({ value, filled: value !== '' });

  // A change the user or a controller asked for. The element follows unless it was canceled. A
  // controlled field waits for its new `value`.
  function write(value: string, reason: InputValueChangeReason, event?: Event) {
    const el = control();
    // Code can only empty a file input: the browser throws on any other text.
    if (el?.type === 'file' && value !== '') return false;
    if (!change('value', value, { reason, event })) return false;
    if (!isControlled()) read(value);
    if (!el || el.value === value) return true;
    writing = true;
    try {
      if (editable(el, value)) insertText(el, { start: 0, end: el.value.length }, value);
      else writeValue(el, value, { asUser: true });
    } finally {
      writing = false;
    }
    return true;
  }

  // Typing, or an IME finishing its text. A canceled change puts the text back, with the caret
  // where it was, controlled or not, since not every framework re-renders an unchanged value.
  function typed(el: TextControl, event: Event) {
    if (writing) return;
    const previous = store.get().value;
    const next = el.value;
    if (next === previous) return;
    if (change('value', next, { reason: 'input-change', event })) {
      if (!isControlled()) read(next);
      return;
    }
    // Mid-composition the IME owns the text. It goes back once composition ends.
    if (isComposing(event)) return;
    const { selectionStart } = el;
    el.value = previous;
    // A date, time, email or number input has no selection, and setting one throws.
    if (selectionStart !== null) {
      const caret = Math.max(0, selectionStart - (next.length - previous.length));
      el.setSelectionRange(caret, caret);
    }
  }

  const api = {
    /** The current value. */
    getValue: () => store.get().value,
    /** Sets the value as if the user typed it, so `input` fires. False when canceled. */
    setValue: (
      value: string,
      { reason = 'imperative', event }: ChangeOptions<InputValueChangeReason> = {},
    ) => write(value, reason, event),
    /** Empties the field, as if the user deleted the text. False when canceled. */
    clear: ({ reason = 'imperative', event }: ChangeOptions<InputValueChangeReason> = {}) =>
      write('', reason, event),
    /** Moves focus to the field. */
    focus: () => control()?.focus(),
    internal: {
      control,
      clearPress: (event?: Event) => write('', 'clear-press', event),
      bind(el: TextControl) {
        textFields.set(el, api);
        // The server markup and a browser restoring the form may disagree with the default. A
        // field with no text, even in its markup, never had the default, which the browser may
        // change on the way in, like a number's letters.
        if (!isControlled()) {
          if (el.value === '' && el.defaultValue === '') writeValue(el, store.get().value);
          read(el.value);
        }
        const onInput = (event: Event) => typed(el, event);
        const doc = pageDocument(el);
        // A reset puts the default back, unless the change is canceled. The browser restores the
        // element's own default, which React moves with a controlled input's value, so
        // `defaultValue` wins when it's set.
        const onReset = (event: Event) => {
          if (event.target !== el.form) return;
          afterReset(event, () => {
            const target = options().defaultValue ?? el.value;
            const show = (value: string) => {
              if (el.value !== value) el.value = value;
            };
            if (target === store.get().value) return show(target);
            if (!change('value', target, { reason: 'reset', event })) show(store.get().value);
            else if (!isControlled()) {
              show(target);
              read(target);
            }
          });
        };
        // Typing goes through `change`, and resets through the reset listener.
        const unwatch = watchValue(el, source => {
          if (source === 'write' && !isControlled()) read(el.value);
        });
        // Bound on the element, so it runs before frameworks hear the event at their root.
        el.addEventListener('input', onInput);
        // Browsers differ on whether an `input` follows the end of a composition.
        el.addEventListener('compositionend', onInput);
        doc.addEventListener('reset', onReset, true);
        return () => {
          textFields.delete(el);
          unwatch();
          el.removeEventListener('input', onInput);
          el.removeEventListener('compositionend', onInput);
          doc.removeEventListener('reset', onReset, true);
        };
      },
    },
  };
  return api;
}

/**
 * A press on a field's surroundings, like its group's text and icons, focuses the field the way a
 * label would. Presses on anything interactive keep their own behavior, even one that removed what
 * was pressed, like a file's remove button.
 * @experimental
 */
export function focusFromSurroundings(
  event: Event | undefined,
  container: HTMLElement | undefined,
  field: TextControl | undefined,
): void {
  const target = event?.target;
  if (!(target instanceof Element) || !target.isConnected || !container || !field) return;
  const interactive = target.closest('button, a[href], input, textarea, select, label, [tabindex]');
  if (interactive && container.contains(interactive)) return;
  field.focus();
}
