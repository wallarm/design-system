// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Upstream `components/token-input/{token-input,token-input-api,token-input-parts}.ts` in one
// file. Ours: positional writes (`setValue(value, reason = 'imperative', event?)`, R337), and
// `insert` takes upstream's `{ at, resolve }` as its fourth argument; `editor()` is a method; no
// `createTokenInputController` (our kernel's `controller` option drives the api), no custom
// element `value` attribute and no `bindInternals` (C10), so the root slot is plain. Our kernel
// writes a controlled `value` option into the store as given, after `sync`, so every read of the
// value goes through `held` (upstream's `normalizedOnce`), and the store subscription is made in
// `onConnect`. The editor's element is kept by its `bind` (upstream `element("editor")`); the
// form input is a hidden textarea wired in `bind`, as combobox's form input.
//
// TokenInput: a text field with atomic tokens, like mentions, files and
// commands in an AI prompt. The value is text and tokens in memory, and one
// codec turns it into text at every boundary: the clipboard, forms and drafts.

import { afterReset, watchFieldsets } from '../../behaviors/fields-and-forms/form';
import { VISUALLY_HIDDEN } from '../../behaviors/fields-and-forms/formControl';
import { announce } from '../../behaviors/platform/announce';
import { writeStyle } from '../../behaviors/popups-and-layers/modal';
import { isDisabled } from '../../collections/listboxParts';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { viewOf } from '../../kernel/narrow';
import type { ChangeDetails, PrimitiveContext } from '../../kernel/types';
import { createUndoStack, type UndoStackOptions } from '../../kernel/undoStack';
import { textDiff } from '../../text/caret';
import type {
  EditorChange,
  TextEditorAdapter,
  TextRange,
  Token,
  TokenInsert,
} from '../../text/textEditor';
import { bindTokenEditing } from './tokenInputEditing';
import {
  checkValue,
  defaultCodec,
  isToken,
  normalizeValue,
  offsetText,
  removedTokens,
  replaceRange,
  sameValue,
  type TokenCodec,
  type TokenInputValue,
  tokenAt,
  tokensOf,
  toLabel,
  toText,
  valueLength,
} from './tokenInputModel';
import { createTokenView, type TokenView } from './tokenInputView';

/**
 * Why a token input's value wants to change.
 * @experimental
 */
export type TokenInputValueChangeReason =
  | 'input-change'
  | 'paste'
  | 'drop'
  | 'cut'
  | 'undo'
  | 'redo'
  | 'remove-press'
  | 'item-press'
  | 'reset'
  | 'restore'
  | 'imperative';

/**
 * What `onSubmit` receives besides the value.
 * @experimental
 */
export type TokenInputSubmitDetails = {
  /** The key press, or the trigger menu item's choice, that submitted. */
  event?: Event;
};

/**
 * What `onValueChange` receives besides the value.
 * @experimental
 */
export type TokenInputValueChangeDetails = ChangeDetails<TokenInputValueChangeReason> & {
  /** The browser's input type for typing, like `"insertText"` or `"deleteContentBackward"`. */
  inputType?: string;
  /** The tokens the old value held and the new one doesn't, matched by id. */
  removed: Token[];
};

/**
 * How Backspace and Delete treat a token next to the caret.
 * @experimental
 */
export type TokenDeletion = 'whole' | 'select' | 'revert';

/**
 * The options `tokenInput` takes. A component takes them as props on its root.
 * @experimental
 */
export interface TokenInputOptions {
  /** The value. Pass it to control the input. */
  value?: TokenInputValue;
  /** The value at first, when uncontrolled. A form reset returns to it. */
  defaultValue?: TokenInputValue;
  /** Runs when typing, pasting, a menu, undo or a controller wants to change the value. `details.reason` says why, `details.removed` lists removed tokens, and `details.cancel()` stops it. */
  onValueChange?: (value: TokenInputValue, details: TokenInputValueChangeDetails) => void;
  /**
   * Runs on the submit shortcut, unless an input method is composing or a trigger menu is open. Without it, the shortcut submits the form the input is in. With neither, the key is left alone, so Enter starts a new line.
   */
  onSubmit?: (value: TokenInputValue, details: TokenInputSubmitDetails) => void;
  /**
   * Which keys submit: `"enter"`, with Shift+Enter for a new line, or `"mod+enter"`, with Enter for a new line, which many Japanese and Chinese writers prefer.
   * @defaultValue "enter"
   */
  submitShortcut?: 'enter' | 'mod+enter';
  /**
   * How Backspace and Delete treat a token next to the caret. `"whole"` removes it in one press,
   * `"select"` selects it first and removes it on the second, and `"revert"` turns it back into its
   * text, so a trigger menu opens on it again.
   * @defaultValue "whole"
   */
  tokenDeletion?: TokenDeletion;
  /**
   * What copying writes as plain text: `"codec"` keeps tokens through any app that pastes text, `"label"` writes what people read.
   * @defaultValue "codec"
   */
  copy?: 'codec' | 'label';
  /**
   * How tokens become text and back, for the clipboard and forms.
   * @defaultValue `[@label](type:value)`
   */
  codec?: TokenCodec;
  /**
   * What a token says to screen readers besides its label, like its kind and status.
   * @defaultValue the type, and "loading" while pending
   */
  getTokenDescription?: (token: Token) => string;
  /** Undo history: how many steps it keeps, and how long a typing pause starts a new step. */
  history?: UndoStackOptions;
  /** Disables the input: it can't be focused or changed, and isn't submitted. */
  disabled?: boolean;
  /** Keeps the input focusable and submitted, but stops changes. */
  readOnly?: boolean;
  /** Blocks form submission while the input is empty. */
  required?: boolean;
  /** The name the codec text submits under. Without one, the input submits nothing. */
  name?: string;
  /** The id of a form to belong to, when the input isn't inside it. */
  form?: string;
}

/**
 * The state the `editor` slot hands its part.
 * @experimental
 */
export type TokenInputEditorState = {
  /** Whether the input holds nothing. */
  empty: boolean;
  /** Whether the input is disabled, by itself or by a `<fieldset>`. */
  disabled: boolean;
  /** Whether the input is read-only: it stays focusable, but typing, pastes and drops don't change it. */
  readOnly: boolean;
};

/**
 * The state the `token` slot hands its part.
 * @experimental
 */
export type TokenInputTokenState = {
  /** The token this part shows: the one the token input renders its content for. */
  token: Token;
  /** Whether the token is in the selection, or selected for removal. */
  selected: boolean;
  /** Whether the token is loading. */
  pending: boolean;
  /** Whether the token needs the user, like an ambiguous mention. */
  unresolved: boolean;
  /** Whether the input is disabled, by itself or by a `<fieldset>`. */
  disabled: boolean;
  /** Whether the input is read-only, so the token's remove button does nothing. */
  readOnly: boolean;
};

/**
 * `tokenInput`'s state.
 * @experimental
 */
export type TokenInputState = {
  value: TokenInputValue;
  /** @internal The value a form reset returns to. */
  initial: TokenInputValue;
  /** @internal Ids of the tokens in the selection, or selected for removal, space-separated. */
  selected: string;
  /** @internal Counts host changes, so frameworks render into new hosts. */
  hosts: number;
  /** @internal Whether a framework renders each token's content. */
  custom: boolean;
  disabled: boolean;
  /** Disabled by a `<fieldset>`. */
  formDisabled: boolean;
  readOnly: boolean;
  required: boolean;
  name: string | undefined;
  form: string | undefined;
};

/**
 * `tokenInput`'s api.
 * @experimental
 */
export interface TokenInputApi {
  /** The value: text and tokens. */
  getValue(): TokenInputValue;
  /** Replaces the value as one undoable step. Returns false when canceled or nothing changed. Throws on a value that isn't text and tokens. */
  setValue(value: TokenInputValue, reason?: TokenInputValueChangeReason, event?: Event): boolean;
  /**
   * Inserts text, a token or a value at the caret, the end or a range, as one undoable step. With
   * `resolve`, a token is pending until it settles. Returns false when canceled.
   */
  insert(
    content: string | TokenInsert | TokenInputValue,
    reason?: TokenInputValueChangeReason,
    event?: Event,
    place?: {
      at?: 'caret' | 'end' | TextRange;
      resolve?: PromiseLike<void | Partial<TokenInsert>>;
    },
  ): boolean;
  /** Removes a token as one undoable step. Returns false when canceled or there's no such token. */
  removeToken(id: string, reason?: TokenInputValueChangeReason, event?: Event): boolean;
  /** Changes a token's status, data or label without an undo step or a caret move. */
  updateToken(id: string, patch: Partial<Omit<Token, 'id'>>): boolean;
  /** Empties the input as one undoable step. */
  clear(event?: Event): void;
  /** Undoes the last step. */
  undo(): boolean;
  /** Redoes the last undone step. */
  redo(): boolean;
  /** Whether there's a step to undo. */
  canUndo(): boolean;
  /** Whether there's a step to redo. */
  canRedo(): boolean;
  /** The value as codec text, like `Ask [@Ada](mention:ada)`. */
  getText(codec?: TokenCodec): string;
  /** The value as people read it, with each token's label. */
  getLabel(): string;
  /** Focuses the editor, with the caret at its start or end. */
  focus(options?: { at?: 'start' | 'end' }): void;
  /** The editor a trigger menu reads and writes. */
  editor(): TextEditorAdapter;
}

// Reasons a person caused, which a trigger menu follows.
const userReasons = new Set<string>(['input-change', 'paste', 'drop', 'cut']);

// A controlled value passed back as the same array keeps its normalized form,
// so tokens keep their ids and hosts.
const normalized = new WeakMap<TokenInputValue, TokenInputValue>();
function normalizedOnce(value: TokenInputValue) {
  let result = normalized.get(value);
  if (!result) {
    normalized.set(value, (result = normalizeValue(value)));
    // Ours: the normalized form is its own, so reading the store twice gives one array.
    normalized.set(result, result);
  }
  return result;
}

// Ours: the value the store holds, normalized (see the header).
const held = (state: TokenInputState) => normalizedOnce(state.value);

function initialTokenInputState(options: TokenInputOptions): TokenInputState {
  const initial = normalizedOnce(options.defaultValue ?? []);
  return {
    value: options.value ? normalizedOnce(options.value) : initial,
    initial,
    selected: '',
    hosts: 0,
    custom: false,
    disabled: !!options.disabled,
    formDisabled: false,
    readOnly: !!options.readOnly,
    required: !!options.required,
    name: options.name,
    form: options.form,
  };
}

// Ours: no `value` here, since the kernel writes a controlled one as given.
function syncTokenInputState(options: TokenInputOptions): Partial<TokenInputState> {
  return {
    disabled: !!options.disabled,
    readOnly: !!options.readOnly,
    required: !!options.required,
    name: options.name,
    form: options.form,
    ...(options.defaultValue === undefined
      ? {}
      : { initial: normalizedOnce(options.defaultValue) }),
  };
}

// The ids of the tokens a selection covers, space-separated.
function selectedIds(value: TokenInputValue, range: TextRange | null) {
  if (!range || range.start === range.end) {
    return '';
  }
  let at = 0;
  const ids: string[] = [];
  for (const segment of value) {
    if (isToken(segment) && segment.id !== undefined && at >= range.start && at < range.end) {
      ids.push(segment.id);
    }
    at += isToken(segment) ? 1 : segment.length;
  }
  return ids.join(' ');
}

// What a token says to screen readers besides its label.
const defaultDescription = (token: Token) =>
  `${token.type}${token.status === 'pending' ? ', loading' : token.status === 'unresolved' ? ', unresolved' : ''}`;

type Edit = {
  reason: TokenInputValueChangeReason;
  event?: Event;
  inputType?: string;
  // The caret or selection after the edit.
  selection?: TextRange;
  // Edits of one group join one undo step, like typing.
  group?: string;
  // Undo and redo move through history instead of adding to it.
  record?: boolean;
  // Whether a person made it, when its reason doesn't say.
  user?: boolean;
};

// The form a control belongs to, like a native control's `form`: the one
// its `form` attribute names, in its document or shadow root, else the one
// it's in. A `form` naming something else means no form, as natively.
function ownerForm(el: Element | null | undefined, formId: string | undefined) {
  if (!el) {
    return null;
  }
  if (formId === undefined) {
    return el.closest('form');
  }
  const root = el.getRootNode();
  const { Document, DocumentFragment } = viewOf(el);
  const named = (
    root instanceof Document || root instanceof DocumentFragment ? root : el.ownerDocument
  ).getElementById(formId);
  return named instanceof HTMLFormElement ? named : null;
}

function tokenInputApi(ctx: PrimitiveContext<TokenInputOptions, TokenInputState>) {
  const { id, store, options } = ctx;
  const change = createChange(ctx);
  const value = () => held(store.get());
  // Ours: the editor's element, kept by its `bind`.
  let editorElement: HTMLElement | undefined;
  let view: TokenView | undefined;
  let selection: TextRange | null = null;
  let focused = false;
  let composing = false;
  // The selection to restore once the DOM shows the next value.
  let pendingSelection: TextRange | undefined;
  // The edit an owner last canceled, which it may write back as its own value.
  let canceled: { value: TokenInputValue; selection?: TextRange; user: boolean } | undefined;
  // The value this instance committed last. Edits build on it, since a
  // controlled value comes back only once the owner renders. It also tells
  // this instance's own changes from a value set from outside.
  let committed = value();
  const listeners = new Set<(change: EditorChange) => void>();
  const history = createUndoStack<{
    value: TokenInputValue;
    selection: TextRange | null;
  }>({ value: value(), selection: null }, () => options().history);
  let messages: string[] = [];

  const codec = () => options().codec ?? defaultCodec;
  const describe = (token: Token) =>
    options().getTokenDescription?.(token) ?? defaultDescription(token);
  const editable = () => {
    const state = store.get();
    return !isDisabled(state) && !state.readOnly;
  };
  const emit = (event: EditorChange) => {
    for (const listener of [...listeners]) listener(event);
  };

  // Says what happened to tokens, a moment later and joined, so several changes at once are one message.
  function say(message: string) {
    messages.push(message);
    announce(messages.join('. '));
    queueMicrotask(() => {
      messages = [];
    });
  }

  function caretAt(offset: number) {
    return { start: offset, end: offset };
  }

  function commit(
    next: TokenInputValue,
    {
      reason,
      event,
      inputType,
      selection: after,
      group,
      record = true,
      user = userReasons.has(reason),
    }: Edit,
  ) {
    const before = committed;
    const nextValue = normalizeValue(next);
    // A controlled owner passes this array back as it is.
    normalized.set(nextValue, nextValue);
    if (sameValue(before, nextValue)) {
      if (after) {
        setSelection(after);
      }
      return false;
    }
    const removed = removedTokens(before, nextValue);
    pendingSelection = after;
    if (after) {
      selection = after;
    }
    committed = nextValue;
    const accepted = change('value', nextValue, { reason, event, inputType, removed });
    if (!accepted) {
      // A canceled edit the browser already made comes out of the DOM.
      committed = before;
      pendingSelection = undefined;
      canceled = { value: nextValue, selection: after, user };
      render();
      return false;
    }
    canceled = undefined;
    if (record) {
      history.record({ value: nextValue, selection: after ?? null }, { group });
    }
    emit({
      type: 'input',
      ...textDiff(offsetText(before), offsetText(nextValue)),
      user,
    });
    for (const token of removed) {
      say(`Removed ${describe(token)} ${token.label}`);
    }
    // A controlled input whose owner didn't take the value shows what it holds,
    // once the owner has had its turn to render.
    if (options().value !== undefined) {
      setTimeout(() => {
        if (committed !== nextValue || value() === nextValue) {
          return;
        }
        committed = value();
        render();
      });
    }
    return true;
  }

  // Shows the current value, and the selection an edit left.
  function render() {
    if (!view) {
      return;
    }
    view.render(value());
    const length = valueLength(value());
    const target = pendingSelection ?? (focused ? selection : null);
    pendingSelection = undefined;
    if (target && focused) {
      view.select({
        start: Math.min(target.start, length),
        end: Math.min(target.end, length),
      });
    }
  }

  // Shows a value the store took. A value from outside, like a controlled reset
  // after sending, is its own undo step. The value this instance sent, passed
  // back, isn't.
  function take(current: TokenInputValue) {
    if (current !== committed) {
      if (!sameValue(current, committed)) {
        history.record({ value: current, selection: null });
      }
      committed = current;
    }
    render();
  }

  // Ours: subscribed while connected (our kernel's rule). A value set while
  // disconnected, like one a hidden <Activity> got, is taken on connect.
  ctx.onConnect(() => {
    let shown = value();
    if (shown !== committed) {
      take(shown);
    }
    return store.subscribe(() => {
      const current = value();
      if (current === shown) {
        return;
      }
      shown = current;
      take(current);
    });
  });

  function setSelection(next: TextRange | null) {
    selection = next;
    if (next && view && focused) {
      view.select(next);
    }
  }

  // Inserts at a range: text, a token followed by a space unless one follows, or a value.
  function insertAt(
    range: TextRange,
    content: string | TokenInsert | TokenInputValue,
    {
      reason,
      event,
      pending,
    }: {
      reason: TokenInputValueChangeReason;
      event?: Event;
      pending?: PromiseLike<void | Partial<TokenInsert>>;
    },
  ) {
    const current = committed;
    const inserted: TokenInputValue = Array.isArray(content)
      ? normalizeValue(content)
      : typeof content === 'string'
        ? [content]
        : normalizeValue([{ ...content, ...(pending ? { status: 'pending' as const } : {}) }]);
    const token = inserted.length === 1 && isToken(inserted[0]) ? inserted[0] : undefined;
    const following = offsetText(current)[range.end];
    if (token && (following === undefined || !/\s/.test(following))) {
      inserted.push(' ');
    }
    const end = range.start + valueLength(inserted);
    const next = replaceRange(current, range, inserted);
    if (!commit(next, { reason, event, selection: caretAt(end) })) {
      return false;
    }
    for (const item of inserted) {
      if (isToken(item)) {
        say(`Inserted ${describe(item)} ${item.label}`);
      }
    }
    if (!token || !pending) {
      return true;
    }
    // An id the value already had is given to its first token, so read the one it ended up with.
    const tokenId = tokenAt(next, range.start)?.id;
    if (tokenId === undefined) {
      return true;
    }
    pending.then(
      patch => updateToken(tokenId, { ...(patch ?? {}), status: patch?.status }),
      () => {
        say(`Couldn't add ${token.label}`);
        removeToken(tokenId, { reason: 'imperative', record: false });
      },
    );
    return true;
  }

  // Rewrites one token everywhere, history included, without an undo step or a caret move.
  function updateToken(tokenId: string, patch: Partial<Omit<Token, 'id'>>) {
    const update = (current: TokenInputValue) =>
      current.map(segment =>
        isToken(segment) && segment.id === tokenId ? { ...segment, ...patch } : segment,
      );
    // History first: a token removed while it loads comes back settled on undo.
    history.map(entry => ({ ...entry, value: update(entry.value) }));
    const before = tokensOf(committed).find(token => token.id === tokenId);
    if (!before) {
      return false;
    }
    const changed = commit(update(committed), {
      reason: 'imperative',
      record: false,
    });
    if (before.status === 'pending' && !patch.status) {
      say(`${patch.label ?? before.label} ready`);
    }
    return changed;
  }

  function removeToken(
    tokenId: string,
    {
      reason = 'imperative',
      record = true,
      event,
    }: {
      reason?: TokenInputValueChangeReason;
      record?: boolean;
      event?: Event;
    } = {},
  ) {
    const remove = (current: TokenInputValue) =>
      current.filter(segment => !(isToken(segment) && segment.id === tokenId));
    if (!record) {
      history.map(entry => ({ ...entry, value: remove(entry.value) }));
    }
    return commit(remove(committed), { reason, event, record });
  }

  function undo(event?: Event) {
    const entry = history.undo();
    return (
      !!entry &&
      commit(entry.value, {
        reason: 'undo',
        event,
        selection: entry.selection ?? undefined,
        record: false,
      })
    );
  }

  function redo(event?: Event) {
    const entry = history.redo();
    return (
      !!entry &&
      commit(entry.value, {
        reason: 'redo',
        event,
        selection: entry.selection ?? undefined,
        record: false,
      })
    );
  }

  // The submit shortcut: `onSubmit`, else its form, which `form` can name
  // from outside it, like a native control's.
  function submit(event?: Event) {
    const onSubmit = options().onSubmit;
    if (onSubmit) {
      return onSubmit(value(), { event });
    }
    ownerForm(editorElement, store.get().form)?.requestSubmit();
  }

  const canSubmit = () => !!options().onSubmit || !!ownerForm(editorElement, store.get().form);

  const editor: TextEditorAdapter = {
    get element() {
      return editorElement;
    },
    textBefore(length) {
      if (!focused || !selection) {
        return null;
      }
      const caret = selection.end;
      const offset = Math.max(0, caret - length);
      return { text: offsetText(committed).slice(offset, caret), offset };
    },
    selection: () => (focused ? selection : null),
    rectAt: offset => view?.rectAt(offset) ?? null,
    replace: (range, content, replaceOptions) => {
      insertAt(range, content, {
        reason: 'item-press',
        pending: replaceOptions?.pending,
      });
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    composing: () => composing,
    tokens: true,
    submit,
  };

  const text = () => toText(value(), codec());

  function reset() {
    // Ours (upstream `keepsValueOnReset`): a controlled value without a default stays the owner's.
    if (options().value !== undefined && options().defaultValue === undefined) {
      return;
    }
    commit(store.get().initial, { reason: 'reset', selection: caretAt(0) });
  }

  const api = {
    id,
    editor: () => editor,
    getValue: () => value(),
    setValue: (
      next: TokenInputValue,
      reason: TokenInputValueChangeReason = 'imperative',
      event?: Event,
    ) => {
      checkValue(next);
      const normalizedNext = normalizeValue(next);
      // The edit an owner canceled and writes back is still the person's.
      const kept = canceled && sameValue(canceled.value, normalizedNext) ? canceled : undefined;
      return commit(normalizedNext, {
        reason,
        event,
        selection: sameValue(committed, normalizedNext)
          ? undefined
          : (kept?.selection ?? caretAt(valueLength(normalizedNext))),
        user: kept?.user,
      });
    },
    getText: (custom?: TokenCodec) => toText(value(), custom ?? codec()),
    getLabel: () => toLabel(value()),
    insert(
      content: string | TokenInsert | TokenInputValue,
      reason: TokenInputValueChangeReason = 'imperative',
      event?: Event,
      {
        at = 'caret',
        resolve,
      }: {
        at?: 'caret' | 'end' | TextRange;
        resolve?: PromiseLike<void | Partial<TokenInsert>>;
      } = {},
    ) {
      checkValue([content].flat());
      const length = valueLength(committed);
      const range =
        typeof at === 'object' ? at : at === 'end' || !selection ? caretAt(length) : selection;
      return insertAt(range, content, { reason, event, pending: resolve });
    },
    updateToken,
    removeToken: (
      tokenId: string,
      reason: TokenInputValueChangeReason = 'imperative',
      event?: Event,
    ) => removeToken(tokenId, { reason, event }),
    undo: () => undo(),
    redo: () => redo(),
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    clear: (event?: Event) => commit([], { reason: 'imperative', event, selection: caretAt(0) }),
    focus({ at = 'end' }: { at?: 'start' | 'end' } = {}) {
      const el = editorElement;
      if (!el) {
        return;
      }
      el.focus({ preventScroll: true });
      setSelection(caretAt(at === 'start' ? 0 : valueLength(value())));
    },
    // Internal. Used by slots, the editing module and adapters.
    internal: {
      options,
      editable,
      codec,
      describe,
      commit,
      undo,
      redo,
      submit,
      canSubmit,
      say,
      seal: history.seal,
      // The latest value, which a controlled owner may not have passed back yet.
      latest: () => committed,
      removeToken,
      caretAt,
      setEditorElement(el: HTMLElement | undefined) {
        editorElement = el;
      },
      setView(next: TokenView | undefined) {
        view = next;
        if (next) {
          render();
          // An editor's followers, like a trigger menu writing its ARIA, may
          // have connected before it was in the page.
          emit({ type: 'selection' });
        }
      },
      view: () => view,
      setSelection(next: TextRange | null) {
        selection = next;
        store.set({ selected: selectedIds(value(), next) });
        emit({ type: 'selection' });
      },
      selection: () => selection,
      setFocused(next: boolean) {
        focused = next;
        if (!next) {
          emit({ type: 'selection' });
        }
      },
      setComposing(next: boolean) {
        composing = next;
        emit({ type: next ? 'compositionstart' : 'compositionend' });
      },
      composing: () => composing,
      // Frameworks render each token's content into its host.
      hosts: () => view?.hosts() ?? [],
      setCustom: (custom: boolean) => store.set({ custom }),
      text,
      reset,
      setFormDisabled: (formDisabled: boolean) => store.set({ formDisabled }),
      restore: (saved: string) => commit(codec().parse(saved), { reason: 'restore' }),
    },
  };

  return api;
}

/**
 * The api with the helpers its slots, the editing module and adapters call (R351).
 * @internal
 */
export type TokenInputInternals = TokenInputApi & ReturnType<typeof tokenInputApi>;

type State = TokenInputState;

function editorState(state: State): TokenInputEditorState {
  return {
    empty: valueLength(held(state)) === 0,
    disabled: isDisabled(state),
    readOnly: state.readOnly,
  };
}

const isSelected = (state: State, tokenId: string) =>
  !!tokenId && ` ${state.selected} `.includes(` ${tokenId} `);

function tokenState(state: State, props: { token?: string }): TokenInputTokenState {
  const token = tokensOf(held(state)).find(candidate => candidate.id === props.token) ?? {
    type: '',
    value: '',
    label: '',
  };
  return {
    token,
    selected: isSelected(state, props.token ?? ''),
    pending: token.status === 'pending',
    unresolved: token.status === 'unresolved',
    disabled: isDisabled(state),
    readOnly: state.readOnly,
  };
}

// The editor keeps white space and new lines as typed. Ours: in the `wds-behaviors` cascade
// layer (upstream `ui-sdk`), so any class wins.
const editorRule =
  '@layer wds-behaviors { :where([data-slot="token-input-editor"]) { white-space: pre-wrap; overflow-wrap: anywhere } :where([data-slot="token-input-host"]) { user-select: all } }';

const keepFocus = (event: Event) => event.preventDefault();

/**
 * Token input: a text field with atomic tokens, like mentions and files.
 * @experimental
 */
export const tokenInput = definePrimitive({
  name: 'token-input',
  state: initialTokenInputState,
  sync: syncTokenInputState,
  controlled: ['value'],
  options: {
    value: 'value',
    onSubmit: 'callback',
    submitShortcut: 'string',
    tokenDeletion: 'string',
    copy: 'string',
    codec: 'value',
    getTokenDescription: 'value',
    history: 'value',
    disabled: 'boolean',
    readOnly: 'boolean',
    required: 'boolean',
    name: 'string',
    form: 'string',
  },
  api: (ctx: PrimitiveContext<TokenInputOptions, TokenInputState>): TokenInputInternals =>
    tokenInputApi(ctx),
  agent: {
    actions: {
      setValue: (api, value: TokenInputValue) => api.setValue(value),
      insert: (api, content: string | TokenInsert) => api.insert(content),
      removeToken: (api, tokenId: string) => api.removeToken(tokenId),
      clear: api => api.clear(),
    },
  },
  slots: {
    // Ours: no `bindInternals` (form-associated custom elements, C10).
    root: {},
    // The editable text. The core owns what's inside it.
    editor: {
      role: 'textbox',
      focus: 'native',
      props: slotProps<{ placeholder?: string }>({ placeholder: 'string' }),
      state: editorState,
      attrs: (state, view) => {
        const { empty, disabled, readOnly } = editorState(state);
        return {
          id: view.id('editor'),
          'aria-multiline': 'true',
          contentEditable: disabled ? 'false' : 'true',
          'aria-placeholder': view.props.placeholder,
          'aria-disabled': disabled ? 'true' : undefined,
          'aria-readonly': readOnly ? 'true' : undefined,
          'aria-required': state.required ? 'true' : undefined,
          'data-empty': empty ? '' : undefined,
          'data-disabled': disabled ? '' : undefined,
          'data-readonly': readOnly ? '' : undefined,
        };
      },
      bind(el, { api, store }) {
        writeStyle(el.ownerDocument, 'wds-token-input', editorRule);
        api.internal.setEditorElement(el);
        const view = createTokenView(el, {
          describe: api.internal.describe,
          customContent: () => store.get().custom,
          // The hosts count what the editor holds now, which the page decides.
          onHosts: () => store.set({ hosts: store.get().hosts + 1 }),
        });
        const typed = view.typedBeforeBind(held(store.get()));
        api.internal.setView(view);
        // After the framework finishes hydrating, which checks the form's text
        // against the value it rendered.
        let bound = true;
        if (typed) {
          queueMicrotask(() => {
            if (bound) {
              api.internal.commit(typed, {
                reason: 'input-change',
                selection: api.internal.caretAt(valueLength(typed)),
              });
            }
          });
        }
        const unbind = bindTokenEditing(el, view, api);
        // Hosts say when their token is selected, for styling chips without a framework part.
        let selected = '';
        const writeSelected = () => {
          const state = store.get();
          if (state.selected === selected) {
            return;
          }
          selected = state.selected;
          for (const { id } of tokensOf(held(state))) {
            if (id !== undefined) {
              view.hostElement(id)?.toggleAttribute('data-selected', isSelected(state, id));
            }
          }
        };
        // A framework can turn custom content on after the hosts exist, or off.
        let custom = store.get().custom;
        const writeLabels = () => {
          if (store.get().custom === custom) {
            return;
          }
          custom = store.get().custom;
          view.showLabels();
        };
        const unsubscribe = store.subscribe(() => {
          writeSelected();
          writeLabels();
        });
        return () => {
          bound = false;
          unsubscribe();
          unbind();
          api.internal.setView(undefined);
          api.internal.setEditorElement(undefined);
          view.destroy();
        };
      },
    },
    // A token's content, rendered by a framework inside its host.
    token: {
      // Internal: passed by renderers, from the host the core renders the token in.
      props: slotProps<{ token: string }>({ token: 'string' }),
      state: (state, view) => tokenState(state, view.props),
      attrs: (state, view) => {
        const { token, pending, unresolved, disabled, readOnly } = tokenState(state, view.props);
        return {
          'data-token-type': token.type,
          'data-pending': pending ? '' : undefined,
          'data-unresolved': unresolved ? '' : undefined,
          'data-disabled': disabled ? '' : undefined,
          'data-readonly': readOnly ? '' : undefined,
          // Ours: upstream's `live` attribute, re-rendered with the state.
          'data-selected': isSelected(state, view.props.token) ? '' : undefined,
        };
      },
    },
    // Removes its token. For pointers only: the keyboard's way is Backspace.
    // Disabled and read-only inputs mark it, so it can hide or dim.
    'token-remove': {
      // Internal: passed by renderers, from the host the core renders the token in.
      props: slotProps<{ token: string }>({ token: 'string' }),
      attrs: state => ({
        'aria-hidden': 'true',
        'data-disabled': isDisabled(state) ? '' : undefined,
        'data-readonly': state.readOnly ? '' : undefined,
      }),
      // Pressing it keeps focus and the caret in the editor (upstream `pressKeepsFocus`).
      on: { pointerdown: keepFocus, mousedown: keepFocus },
      press: ({ api, props }, event) => {
        if (api.internal.editable()) {
          api.internal.removeToken(props.token, { reason: 'remove-press', event });
        }
      },
    },
    // A visually hidden textarea with the codec text, so forms submit, reset
    // and validate it. A textarea, since a text input drops new lines.
    'form-input': {
      attrs: (state, view) => ({
        id: view.id('form-input'),
        name: state.name,
        form: state.form,
        required: state.required || undefined,
        disabled: state.disabled || undefined,
        'aria-hidden': 'true',
        tabIndex: -1,
        style: VISUALLY_HIDDEN,
      }),
      bind: (el, { api, store }) => {
        if (!(el instanceof viewOf(el).HTMLTextAreaElement)) return;
        const input = el;
        // Ours (upstream `bindValueInput`): the DOM property, so React leaves it uncontrolled.
        const write = () => {
          const next = api.internal.text();
          if (input.value !== next) input.value = next;
        };
        write();
        const off = store.subscribe(write);
        // The browser focuses an invalid required control to show its message; focus goes on to the editor.
        const onFocus = () => api.focus();
        el.addEventListener('focus', onFocus);
        const doc = el.ownerDocument;
        const onReset = (event: Event) => {
          if (event.target !== input.form) return;
          afterReset(event, () => api.internal.reset());
        };
        doc.addEventListener('reset', onReset, { capture: true });
        // A disabled `<fieldset>` around it disables the input.
        const unwatchFieldsets = watchFieldsets(el, api.internal.setFormDisabled);
        return () => {
          off();
          el.removeEventListener('focus', onFocus);
          doc.removeEventListener('reset', onReset, { capture: true });
          unwatchFieldsets();
          api.internal.setFormDisabled(false);
        };
      },
    },
  },
});
