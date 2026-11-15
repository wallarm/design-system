import { moveIndex, type RovingCandidate, rovingStop, stepFor } from '../collections/collection';
import type { PrimitiveContext } from '../kernel/types';

export interface RovingFocusOptions<S> {
  /** The state field holding the stop key (`string | null`). */
  key: keyof S & string;
  /** Which arrows move focus. Defaults to `'vertical'`. */
  orientation?: () => 'horizontal' | 'vertical' | 'both';
  /** Whether moving past either end wraps. Defaults to `false`. */
  loop?: () => boolean;
  /** Whether disabled items are skipped by the keyboard and never hold the stop. Defaults to `true`. */
  skipDisabled?: boolean;
  /** The item that takes the stop before focus moved in the group, e.g. the selected value. */
  preferred?: (state: S) => string | null;
  /**
   * Whether the stop stays on the item focused last after focus leaves the group. Defaults to
   * `true`; `false` gives it back to `preferred` (APG tabs: the selected tab is the tab stop).
   */
  remember?: boolean;
}

export interface RovingFocus {
  /**
   * Joins an item from its slot's `bind`; returns the cleanup. Pass a fresh snapshot (a getter is
   * not re-read); `update` replaces it when the item's props change.
   */
  register(key: string, el: HTMLElement, item: { disabled: boolean }): () => void;
  /** Replaces a registered item's data and recomputes the stop; call it from the slot's `update`. */
  update(key: string, item: { disabled: boolean }): void;
  /**
   * The item's `tabIndex`: `0` for the stop, `-1` for the rest. Pure, so `attrs` can call it.
   * With no stop yet (server render, or before any item registered) every enabled item is `0`,
   * so the group stays reachable by Tab; it collapses to one stop once the items register.
   */
  tabIndex(stop: string | null, key: string, disabled?: boolean): 0 | -1;
  /** Moves focus for a key pressed in an item; returns the key moved to and prevents the default. */
  keydown(event: KeyboardEvent): string | undefined;
  /** Focuses an item and moves the stop to it; an item that can't take focus is ignored. */
  focus(key: string): void;
}

interface Entry {
  el: HTMLElement;
  item: { disabled: boolean };
}

/**
 * One tab stop for a group of items, with arrow keys between them. The stop lives in the store
 * under `options.key` and is computed outside render: on register/unregister/update, on store
 * changes, and before a key press. `tabIndex` only compares keys.
 */
export function createRovingFocus<O, S>(
  ctx: PrimitiveContext<O, S>,
  options: RovingFocusOptions<S>,
): RovingFocus {
  const { store } = ctx;
  const skipDisabled = options.skipDisabled ?? true;
  const remember = options.remember ?? true;
  const entries = new Map<string, Entry>();
  // The item focus was moved to last, which keeps the stop until the preferred item changes.
  let remembered: string | null = null;
  let preferred = options.preferred?.(store.get()) ?? null;
  // The item focus is in, so its unregister can tell that focus fell to <body> with it.
  let focused: HTMLElement | null = null;
  const onFocusIn = (event: FocusEvent) => {
    focused = event.currentTarget as HTMLElement;
  };
  // A blur while still in the document is focus moving on; a removed node keeps the mark.
  const onFocusLeave = (event: FocusEvent) => {
    if (focused?.isConnected && focused === event.currentTarget) focused = null;
  };

  const focusable = (entry: Entry) => !(skipDisabled && entry.item.disabled);
  // Document order; detached elements go last in registration order (the sort is stable and the
  // map keeps insertion order), since their compareDocumentPosition is implementation-specific.
  const ordered = () =>
    [...entries].sort(([, { el: a }], [, { el: b }]) => {
      if (a === b || (!a.isConnected && !b.isConnected)) return 0;
      if (!a.isConnected || !b.isConnected) return a.isConnected ? -1 : 1;
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
  const setStop = (stop: string | null) => store.set({ [options.key]: stop } as Partial<S>);

  function recompute() {
    const candidates: RovingCandidate[] = ordered().map(([key, entry]) => ({
      key,
      disabled: entry.item.disabled,
      focusable: focusable(entry),
      preferred: key === preferred,
    }));
    setStop(rovingStop(candidates, remembered));
  }

  function sync() {
    const next = options.preferred?.(store.get()) ?? null;
    if (next !== preferred) {
      preferred = next;
      remembered = null;
    }
    // With no items yet, keep a stop the primitive's state may have computed from data.
    if (entries.size) recompute();
  }
  // Catch up with changes made while disconnected (or before the first connect), then follow.
  ctx.onConnect(() => {
    sync();
    return store.subscribe(sync);
  });

  // Focus left the group: forget the item it was on.
  function onFocusOut(event: FocusEvent) {
    const to = event.relatedTarget;
    if (to instanceof Node && [...entries.values()].some(entry => entry.el.contains(to))) return;
    remembered = null;
    recompute();
  }

  // The focused item unmounted: once the commit is done, put focus on the new stop, unless
  // something else took focus meanwhile.
  function recoverFocus() {
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    const stop = store.get()[options.key] as string | null;
    const entry = stop === null ? undefined : entries.get(stop);
    if (entry?.el.isConnected) moveTo(stop as string, entry.el);
  }

  function moveTo(key: string, el: HTMLElement) {
    remembered = key;
    setStop(key);
    el.focus();
  }

  return {
    register(key, el, item) {
      const entry = { el, item };
      entries.set(key, entry);
      if (!remember) el.addEventListener('focusout', onFocusOut);
      el.addEventListener('focusin', onFocusIn);
      el.addEventListener('focusout', onFocusLeave);
      recompute();
      return () => {
        el.removeEventListener('focusout', onFocusOut);
        el.removeEventListener('focusin', onFocusIn);
        el.removeEventListener('focusout', onFocusLeave);
        // A StrictMode re-bind or a key reused by a new element may have replaced the entry.
        if (entries.get(key) !== entry) return;
        entries.delete(key);
        if (remembered === key) remembered = null;
        // React detaches refs before it removes the node, so focus is usually still inside;
        // otherwise the node was removed first and focus fell to <body> with it.
        const hadFocus = el.contains(document.activeElement) || (focused === el && !el.isConnected);
        if (focused === el) focused = null;
        recompute();
        if (hadFocus) queueMicrotask(recoverFocus);
      };
    },
    update(key, item) {
      const entry = entries.get(key);
      if (!entry) return;
      // Pass a fresh snapshot: the slot's `update` runs every commit, so only a change recomputes.
      const changed = entry.item.disabled !== item.disabled;
      entry.item = item;
      if (changed) recompute();
    },
    tabIndex: (stop, key, disabled) =>
      stop === null ? (disabled ? -1 : 0) : stop === key ? 0 : -1,
    keydown(event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.isComposing) return;
      recompute();
      const all = ordered();
      // `event.currentTarget` is React's root here. Only the item itself: keys typed in a
      // descendant (an input, a nested group) are not the group's.
      const at = all.findIndex(([, entry]) => entry.el === event.target);
      const current = all[at];
      if (!current) return;
      const rtl = getComputedStyle(current[1].el).direction === 'rtl';
      const step = stepFor(event.key, options.orientation?.() ?? 'vertical', rtl);
      if (step === undefined) return;
      const list = all.filter(([, entry]) => focusable(entry));
      const loop = options.loop?.() ?? false;
      let from = list.indexOf(current);
      if (from === -1) {
        // A disabled item that still got focus: step from its place among the focusable ones.
        const before = all.slice(0, at).filter(([, entry]) => focusable(entry)).length;
        from = typeof step === 'number' && step > 0 ? before - 1 : before;
        if (typeof step === 'number' && !loop && (from + step < 0 || from + step >= list.length))
          return;
      }
      const next = list[moveIndex(from, step, list.length, loop)];
      if (!next || next === current) return;
      event.preventDefault();
      moveTo(next[0], next[1].el);
      return next[0];
    },
    focus(key) {
      const entry = entries.get(key);
      if (entry && focusable(entry)) moveTo(key, entry.el);
    },
  };
}
