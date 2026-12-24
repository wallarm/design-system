// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Editing a value where it's shown: a cell in a table, a title on a card, a
// file's name in a list. Enter or F2 starts editing and keeps the text, typing
// a character starts over with it, like a spreadsheet; Enter or leaving
// saves, Escape puts the text back, and focus goes back to where editing
// started either way.
// Ours (DS InlineEdit, Attribute, EditableCell):
// - `commit` may return a Promise: the edit is `pending()` until it settles; meanwhile another
//   end and a focus-out do nothing, and a cancel drops its late answer.
// - `commitUnchanged` commits a value equal to the shown one (upstream saves it unseen).
// - `draft` reads the edited value of an editor that isn't a text input (a select, a date):
//   `Value` needn't be a string, and `bindInput` is optional.
// - `inputKeydown` leaves an Escape a popup inside already took (`defaultPrevented`), stops it
//   only with `stopEscape` (default, upstream's), prevents it unless `preventEscape: false`, and
//   takes `submitKey`, `submitOn` and `tab: 'native'`. `submitOn` also decides what a focus-out does.
// - `onCancel` hears a cancel, with its reason; `returnFocus` names where focus goes back to when
//   the element that started editing was replaced while it ran, or `false` to leave it.
import { isComposing } from '../../kernel/events';
import { prop } from '../../kernel/narrow';
import { fieldEntry } from '../../kernel/store';
import type { FieldOf, Store } from '../../kernel/types';
import { focusables } from '../focus-and-keys/tabbable';

/**
 * Why an edit started or ended.
 * @experimental
 */
export type InlineEditReason =
  | 'edit-key'
  | 'type'
  | 'double-click'
  | 'enter-key'
  | 'escape-key'
  | 'focus-out'
  | 'tab-key'
  | 'imperative';

/**
 * What saves an edit: Enter, leaving, both, or neither (the editor saves itself, like a select
 * that commits as it closes). Under `enter`, leaving cancels; under `none`, it does nothing.
 * @experimental
 */
export type InlineEditSubmitOn = 'enter' | 'blur' | 'both' | 'none';

/**
 * How `createInlineEdit` reads and saves values.
 * @experimental
 */
export type InlineEditOptions<State extends object, Value = string> = {
  /** The state key that holds the id being edited, or `null`. */
  key: FieldOf<State, string | null>;
} & InlineEditValues<Value>;

/**
 * The values `createInlineEdit` reads and saves: a `Value` that isn't a string comes from
 * `draft`; without `draft`, the value is the bound input's text, so it is a string.
 * @experimental
 */
export type InlineEditValues<Value = string> =
  | (InlineEditValueOptions<Value> & {
      /** Reads the edited value, for an editor that isn't a text input (a select, a date). */
      draft: (id: string) => Value;
    })
  | (InlineEditValueOptions<string> & { draft?: undefined });

/**
 * What `createInlineEdit` takes besides `key` and `draft`.
 * @experimental
 */
export interface InlineEditValueOptions<Value> {
  /** The value an id shows now, put in the input when editing starts. */
  value: (id: string) => Value;
  /**
   * Saves the value and returns whether it went through. Return `false` to
   * keep editing, like when the text isn't valid. A Promise holds the edit
   * `pending()` until it settles; a rejection keeps editing, as `false` does.
   */
  commit: (
    id: string,
    value: Value,
    details: { reason: InlineEditReason; event?: Event },
  ) => boolean | Promise<boolean>;
  /** Whether an id can't be edited. */
  disabled?: (id: string) => boolean;
  /** Commits a value equal to the shown one too. By default it ends without calling `commit`. */
  commitUnchanged?: boolean;
  /** Whether two values are the same. Defaults to `Object.is`. */
  equals?: (a: Value, b: Value) => boolean;
  /** What saves: Enter, leaving, both or neither. Read at each key and focus-out. Defaults to `both`. */
  submitOn?: () => InlineEditSubmitOn;
  /** Whether a key in the input saves. Defaults to Enter, except Shift+Enter in a textarea. */
  submitKey?: (event: KeyboardEvent) => boolean;
  /** `save` (default): Tab saves and focus goes back; `native`: Tab moves focus, and leaving decides. */
  tab?: 'save' | 'native';
  /** Whether Escape stops at the input, so a popup around it stays open. Defaults to `true`. */
  stopEscape?: boolean;
  /**
   * Whether Escape's default is prevented, which marks the key taken: a dialog around (the
   * layers) skips a prevented Escape. `false`, with `stopEscape: false`, lets a dialog around
   * close on the same press, as Ark's does. Defaults to `true`.
   */
  preventEscape?: boolean;
  /** Whether the input's text is selected as editing starts (else the caret goes to the end). Defaults to `true`. */
  selectOnStart?: () => boolean;
  /** Hears a cancel: Escape, a focus-out under `submitOn: 'enter'`, or an api call. */
  onCancel?: (id: string, details: { reason: InlineEditReason; event?: Event }) => void;
  /**
   * Where focus goes back to when an edit ends with Enter or Escape, when the element that
   * started it is gone, like a preview a component renders again. Read as it ends. `false`
   * leaves focus where it is, like for a value that starts editing when it gets focus.
   */
  returnFocus?: (id: string) => HTMLElement | null | undefined | false;
}

const defaultSubmitKey = (event: KeyboardEvent) =>
  event.key === 'Enter' && !(event.target instanceof HTMLTextAreaElement && event.shiftKey);

/**
 * Lets users edit a value in place (`options` may be a function, read at each use). Call it once in `api`, keep it on the
 * api, render an input for the id `editing(state)` returns, and wire it:
 *
 * ```ts
 * cell: slot({ on: { keydown: (event, { api, key }) => api.edit.keydown(event, key) } }),
 * input: slot({
 *   on: { keydown: (event, { api }) => api.edit.inputKeydown(event), focusout: (event, { api }) => api.edit.end("focus-out", event) },
 *   bind: (el, { api }) => api.edit.bindInput(el as HTMLInputElement),
 * })
 * ```
 *
 * Tab saves too and returns `true`, with focus back where editing started,
 * so a grid can move on to the next cell, as a spreadsheet does.
 * @experimental
 */
export function createInlineEdit<State extends object, Value = string>(
  context: { store: Store<State> },
  options: InlineEditOptions<State, Value> | (() => InlineEditOptions<State, Value>),
) {
  const { store } = context;
  // A function is read at each use, so a framework can pass its latest options.
  const read = typeof options === 'function' ? options : () => options;
  // `key` names any key of the state, so the id is read and written by name.
  const editingIn = (state: State) => {
    const id = prop(state, read().key);
    return typeof id === 'string' ? id : null;
  };
  const editing = () => editingIn(store.get());
  let input: HTMLInputElement | HTMLTextAreaElement | undefined;
  // Where focus was when editing started, to go back to, and the value the input starts with.
  let origin: HTMLElement | undefined;
  let start: { text: string; typed: boolean } | undefined;
  // The Rename button or menu item that started editing may be gone by the
  // end, so focus can fall back to the focusable element around the input.
  let inputHolder: HTMLElement | null = null;
  // The commit under way: an end or a cancel replaces it, so a late answer finds it changed.
  let pending: symbol | null = null;
  const set = (id: string | null) => {
    store.set(fieldEntry<State, string | null>(read().key, id));
  };

  function finish(id: string, refocus: boolean) {
    set(null);
    const targets = [origin, inputHolder];
    origin = undefined;
    inputHolder = null;
    input = undefined;
    start = undefined;
    pending = null;
    // Only when focus was lost with the input: code that moved it on, like a
    // grid going to the next cell after Tab, keeps its place.
    if (refocus) {
      queueMicrotask(() => {
        const fallback = read().returnFocus?.(id);
        if (fallback === false) return;
        const back = [...targets, fallback].find(el => el?.isConnected);
        const active = back?.ownerDocument.activeElement;
        if (back && (!active || active === back.ownerDocument.body || !active.isConnected)) {
          back.focus();
        }
      });
    }
  }

  const api = {
    /** The id being edited, or `null`. */
    editing(state: State) {
      return editingIn(state);
    },
    /** Whether a commit's Promise is still running. */
    pending() {
      return pending !== null;
    },
    /** Starts editing an id. With `text`, the input starts with it instead of the value, as typing does. */
    start(
      id: string,
      details: { reason: InlineEditReason; event?: Event; text?: string } = {
        reason: 'imperative',
      },
    ) {
      if (read().disabled?.(id) || editing() === id) {
        return false;
      }
      const active = typeof document === 'undefined' ? null : document.activeElement;
      origin = active instanceof HTMLElement ? active : undefined;
      const value = read().value(id);
      start =
        details.text === undefined
          ? { text: String(value ?? ''), typed: false }
          : { text: details.text, typed: true };
      pending = null;
      set(id);
      return true;
    },
    /**
     * Handles a key pressed where the value shows and returns whether it
     * started editing: Enter or F2 with the text, a printable character
     * with that character.
     */
    keydown(event: KeyboardEvent, id: string) {
      if (event.defaultPrevented || editing() || event.ctrlKey || event.metaKey || event.altKey) {
        return false;
      }
      if (event.key === 'Enter' || event.key === 'F2') {
        event.preventDefault();
        return api.start(id, { reason: 'edit-key', event });
      }
      if (event.key.length === 1 && event.key !== ' ') {
        event.preventDefault();
        return api.start(id, { reason: 'type', event, text: event.key });
      }
      return false;
    },
    /** Starts editing on a double click, as most tables do. */
    dblclick(event: MouseEvent, id: string) {
      return api.start(id, { reason: 'double-click', event });
    },
    /**
     * Focuses the input once it renders, and fills it unless `draft` reads the value (a
     * controlled input fills itself). Return its cleanup from the input slot's `bind`.
     */
    bindInput(el: HTMLInputElement | HTMLTextAreaElement) {
      input = el;
      inputHolder = el.parentElement?.closest<HTMLElement>(focusables) ?? null;
      if (!read().draft && start) el.value = start.text;
      el.focus();
      // Typing replaces, so the caret goes after the typed character; Enter keeps the text selected.
      if (start?.typed || read().selectOnStart?.() === false) {
        el.setSelectionRange(el.value.length, el.value.length);
      } else {
        el.select();
      }
      return () => {
        if (input === el) {
          input = undefined;
        }
      };
    },
    /** Handles a key in the input: Enter and Tab save, Escape puts the value back. Returns whether it handled the key. */
    inputKeydown(event: KeyboardEvent) {
      if (isComposing(event)) {
        return false;
      }
      const submitOn = read().submitOn?.() ?? 'both';
      if ((read().submitKey ?? defaultSubmitKey)(event)) {
        if (submitOn !== 'enter' && submitOn !== 'both') return false;
        event.preventDefault();
        void api.end('enter-key', event);
        return true;
      }
      // A popup inside the editor that closed on this Escape already took it.
      if (event.key === 'Escape' && !event.defaultPrevented) {
        if (read().preventEscape ?? true) event.preventDefault();
        // A popup around the grid would close on the same press.
        if (read().stopEscape ?? true) event.stopPropagation();
        api.cancel('escape-key', event);
        return true;
      }
      if (event.key === 'Tab' && (read().tab ?? 'save') === 'save') {
        event.preventDefault();
        void api.end('tab-key', event);
        return true;
      }
      return false;
    },
    /**
     * Saves what the editor holds and stops editing. Returns whether it saved, or a Promise of
     * it while `commit`'s runs. A focus-out follows `submitOn`: it cancels under `enter`, and
     * does nothing under `none` or while a commit is pending.
     */
    end(reason: InlineEditReason = 'imperative', event?: Event): boolean | Promise<boolean> {
      const id = editing();
      if (!id || pending) {
        return false;
      }
      if (reason === 'focus-out') {
        const submitOn = read().submitOn?.() ?? 'both';
        if (submitOn === 'none') return false;
        if (submitOn === 'enter') {
          api.cancel('focus-out', event);
          return false;
        }
      }
      const options = read();
      return options.draft
        ? save(id, options, options.draft(id), reason, event)
        : save(id, options, input?.value ?? start?.text ?? '', reason, event);
    },
    /** Stops editing without saving, and drops the answer of a commit still running. */
    cancel(reason: InlineEditReason = 'imperative', event?: Event) {
      const id = editing();
      if (id) {
        finish(id, reason !== 'focus-out');
        read().onCancel?.(id, { reason, event });
      }
    },
  };

  // Commits `value` with the options that read it: the draft's `Value`, or the input's text.
  function save<V>(
    id: string,
    options: InlineEditValueOptions<V>,
    value: V,
    reason: InlineEditReason,
    event: Event | undefined,
  ): boolean | Promise<boolean> {
    const refocus = reason !== 'focus-out';
    const settle = (saved: boolean, token: symbol | null) => {
      if (pending !== token || editing() !== id) return false;
      pending = null;
      if (!saved) {
        if (refocus) input?.focus();
        return false;
      }
      finish(id, refocus);
      return true;
    };
    if (!options.commitUnchanged && (options.equals ?? Object.is)(value, options.value(id))) {
      return settle(true, null);
    }
    // Pending from the call on: a commit that moves focus (a confirmation) re-enters as a
    // focus-out, which must wait.
    const token = Symbol('inline-edit-commit');
    pending = token;
    let result: boolean | Promise<boolean>;
    try {
      result = options.commit(id, value, { reason, event });
    } catch {
      result = false;
    }
    if (typeof result === 'boolean') {
      if (pending !== token) return false;
      pending = null;
      return settle(result, null);
    }
    return Promise.resolve(result).then(
      saved => settle(saved, token),
      () => settle(false, token),
    );
  }
  return api;
}

/**
 * What `createInlineEdit` returns.
 * @experimental
 */
export type InlineEdit<Value = string> = ReturnType<
  typeof createInlineEdit<Record<string, unknown>, Value>
>;
