import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import { currentCause } from '../../kernel/source';
import { type TextControl, writeValue } from '../../kernel/writeValue';
import { insertText } from '../../text/caret';

// A plain `<input>` or `<textarea>` as an instance, so the watchers (and the agent bridge) see it
// (bridge.md D8). The element owns its value: the store only mirrors it, so `value` is a state key
// for the changes, values and history the bridge keeps, and the hook never passes it as an option.

/** @experimental */
export type NativeFieldOptions = Record<never, never>;

/** @experimental */
export interface NativeFieldState {
  value: string;
}

/** @experimental */
export interface NativeFieldApi {
  /** Starts mirroring `el`: each `input` reports a `value` change. Returns the unbind. */
  bind(el: TextControl): () => void;
  /** The bound element's value, else the last one mirrored. */
  getValue(): string;
  /**
   * Writes the value as typing would (`input` fires); whether the element now holds it. In the field
   * that has focus it is one edit the person can undo.
   */
  setValue(value: string): boolean;
  /** Empties the field, as `setValue('')`; whether it is now empty. */
  clear(): boolean;
}

// Whether `value` can go in as one native edit, which Cmd+Z undoes. Only in the field that already
// has focus, since the edit focuses its field, and the person's focus stays theirs (R265). An email,
// number or date field has no selection to replace (`null`), and an edit past `maxlength` is cut.
const editable = (el: TextControl, value: string, root = el.getRootNode()) =>
  'activeElement' in root &&
  root.activeElement === el &&
  el.selectionStart !== null &&
  // oxlint-disable-next-line typescript/no-deprecated -- execCommand is the only edit the browser's undo stack records; checked here before use
  typeof el.ownerDocument.execCommand === 'function' &&
  (el.maxLength < 0 || value.length <= el.maxLength);

/**
 * A native text field (`input`, `textarea`) joined to the kernel, unchanged in markup and behavior.
 * @experimental
 */
export const nativeField = definePrimitive({
  name: 'native-field',
  state: (_options: NativeFieldOptions): NativeFieldState => ({ value: '' }),
  controlled: ['value'],
  agent: {
    actions: { setValue: (api: NativeFieldApi, value: string) => api.setValue(String(value)) },
    read: (_state, api) => ({ value: api.getValue() }),
  },
  api: (ctx): NativeFieldApi => {
    const change = createChange(ctx);
    let bound: TextControl | null = null;
    // Set while `setValue` writes: the browser marks the `input` of its own edit as a person's.
    let writing = false;
    const api: NativeFieldApi = {
      bind(el) {
        bound = el;
        // The value it starts with is not a change; it is the `previous` of the first one.
        ctx.store.set({ value: el.value });
        // An app that sets the value from code fires no `input`: mirror it before an edit, so the
        // edit's `previous` is what the element showed.
        const mirror = () => ctx.store.set({ value: el.value });
        // Every `input` is an edit, even one back to a value the store missed (an autofill fires no
        // `beforeinput`), so it is always heard.
        const onInput = (event: Event) => {
          const source = writing ? { source: currentCause() ?? ('programmatic' as const) } : {};
          change('value', el.value, { reason: 'input-change', event, ...source }, true);
        };
        el.addEventListener('beforeinput', mirror);
        el.addEventListener('input', onInput);
        return () => {
          el.removeEventListener('beforeinput', mirror);
          el.removeEventListener('input', onInput);
          if (bound === el) bound = null;
        };
      },
      getValue: () => bound?.value ?? ctx.store.get().value,
      setValue(value) {
        if (!bound) return false;
        // Code can only empty a file input: the browser throws on any other text (UI SDK
        // 1b357fa7, R287), so refuse it before the store or the element sees it.
        if (bound.type === 'file' && value !== '') return false;
        ctx.store.set({ value: bound.value });
        if (bound.value === value) return true;
        writing = true;
        try {
          if (editable(bound, value)) {
            insertText(bound, { start: 0, end: bound.value.length }, value);
          } else writeValue(bound, value, { asUser: true });
        } finally {
          writing = false;
        }
        // A controlled owner that refused it put its own value back with no `input`: mirror that,
        // so the store holds what the element shows, not the refused value.
        if (bound.value !== value) ctx.store.set({ value: bound.value });
        return bound.value === value;
      },
      clear: () => api.setValue(''),
    };
    return api;
  },
  slots: { root: {} },
});
