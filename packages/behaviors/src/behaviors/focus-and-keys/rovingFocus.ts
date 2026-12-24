// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Only the `move` option and its pending focus to a key that mounts later (roving-focus.ts
// `moveTo`, `focusPending`, given up once the person moves on: move-wait.ts), and data mode's
// late focus and "unmount is not removal" (listbox-engine.ts `focusWhenMounted`, `left`) are
// ported; the rest is our own.
import {
  moveIndex,
  pageStep,
  type RovingCandidate,
  rovingStop,
  stepFor,
} from '../../collections/collection';
import { isComposing } from '../../kernel/events';
import { prop } from '../../kernel/narrow';
import { createOrder } from '../../kernel/order';
import { fieldEntry } from '../../kernel/store';
import type { FieldOf, ListHighlightDetails, PrimitiveContext } from '../../kernel/types';
import { createTypeahead, isTypeaheadKey, labelOf } from '../../text/typeahead';
import { watchMoveWait } from './moveWait';

/** @experimental */
export interface RovingFocusOptions<S> {
  /** The state field holding the stop key (`string | null`). */
  key: FieldOf<S, string | null>;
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
   * With `true`, an item focused by a click or `el.focus()` takes the stop too, not only arrows.
   */
  remember?: boolean;
  /** Whether a printable key moves focus to the next item whose label starts with it. Defaults to `false`. */
  typeahead?: () => boolean;
  /**
   * The key focus moves to for a key press, or `undefined` to leave the press alone. Replaces the
   * arrows, Home and End along `orientation`, for any other shape, like `spatialMove()` on a board.
   * The key may be one that isn't mounted yet, like the first day of next month in a calendar:
   * the stop moves to it at once, `reveal` runs for it, and focus follows when it registers, unless
   * the person presses a key or the page or focus goes elsewhere first (R173). Data mode ignores
   * an unmounted key here. Ported from UI SDK's roving focus.
   */
  move?: (event: KeyboardEvent, context: RovingFocusMoveContext) => string | undefined;
  /**
   * The data order, for a list whose rows mount late (a virtualized window); `undefined` keeps
   * the document order. It replaces the DOM sort, labels and disabled: keys, typeahead and the
   * stop run over it, a move to an unmounted key focuses it once it registers, and a focused row
   * that unmounts keeps focus where it fell while its key is still here (R88). Return the same
   * array while the data is the same: the stop is recomputed only when it, `preferred` or the
   * remembered item change. A custom `move` still sees only the mounted items.
   */
  items?: () => readonly RovingDatum[] | undefined;
  /** How many items PageUp/PageDown move focus by; they do nothing when absent (R85). */
  page?: number;
  /**
   * A non-pointer move, mounted or not: the consumer scrolls its window to `details.index`. Focus
   * follows an unmounted key once it registers, unless the person presses a key or the page, or
   * focus goes elsewhere, first.
   */
  reveal?: (key: string, details: ListHighlightDetails) => void;
  /**
   * An arrow, Home or End that can't move on from `key` (a clamped end, no `loop`). The press is
   * left alone, not prevented; a paged list asks for its next page here (R104).
   */
  clamped?: (key: string) => void;
}

/**
 * An item of the data order (`items`).
 * @experimental
 */
export interface RovingDatum {
  key: string;
  disabled?: boolean;
  /** What typeahead matches; defaults to the mounted item's label or text. */
  label?: string;
}

/**
 * What a custom `move` gets besides the event.
 * @experimental
 */
export interface RovingFocusMoveContext {
  /** The item focus is on. */
  from: { key: string; el: HTMLElement };
  /** The items that can take focus now, in document order. */
  items: readonly { key: string; el: HTMLElement }[];
  /** Whether the item is laid out right to left, so Left and Right swap. */
  rtl: boolean;
}

/**
 * What an item registers with: a fresh snapshot, replaced by `update`.
 * @experimental
 */
export interface RovingItem {
  disabled: boolean;
  /**
   * A disabled item that still takes focus and the arrows' stops (APG: disabled but focusable,
   * UI SDK `focusableWhenDisabled`); it never claims the stop while an enabled item can.
   */
  focusable?: boolean;
  /** What typeahead matches; defaults to the item's text (`labelOf`). */
  label?: string;
  /** The item that takes focus when this one unmounts while focused, e.g. a tree row's parent. */
  fallback?: string;
}

/** @experimental */
export interface RovingFocus {
  /**
   * Joins an item from its slot's `bind`; returns the cleanup. Pass a fresh snapshot (a getter is
   * not re-read); `update` replaces it when the item's props change. Items that join before the
   * group connects take their stop when it connects, so a mount puts them in order once.
   */
  register(key: string, el: HTMLElement, item: RovingItem): () => void;
  /** Replaces a registered item's data and recomputes the stop; call it from the slot's `update`. */
  update(key: string, item: RovingItem): void;
  /**
   * The item's `tabIndex`: `0` for the stop, `-1` for the rest. Pure, so `attrs` can call it.
   * With no stop yet (server render, or before any item registered) every enabled item is `0`,
   * so the group stays reachable by Tab; it collapses to one stop once the items register.
   */
  tabIndex(stop: string | null, key: string, disabled?: boolean): 0 | -1;
  /** Moves focus for a key pressed in an item; returns the key moved to and prevents the default. */
  keydown(event: KeyboardEvent): string | undefined;
  /** Focuses an item and moves the stop to it; an item that can't take focus is ignored (`false`). */
  focus(key: string): boolean;
  /** The key of the registered item `el` is, for behaviors layered on top (tree navigation). */
  keyOf(el: EventTarget | null): string | undefined;
  /** The keys the keyboard reaches (registered, not skipped as disabled), in document order. */
  keys(): string[];
  /** The key's place in the data (`items`), or in the document order without it; -1 for none. */
  index(key: string): number;
  /** Whether a typeahead query is in progress, so Space continues it rather than pressing. */
  typing(): boolean;
}

// An item as the keyboard sees it: a mounted entry, or a datum whose row isn't mounted.
interface Row {
  key: string;
  el?: HTMLElement;
  disabled: boolean;
  focusable?: boolean;
  label?: string;
}

interface Entry {
  key: string;
  el: HTMLElement;
  item: RovingItem;
}

/**
 * One tab stop for a group of items, with arrow keys between them. The stop lives in the store
 * under `options.key` and is computed outside render: on connect, on register/unregister/update
 * once connected, on store changes, and before a key press. `tabIndex` only compares keys.
 * @stable
 */
export function createRovingFocus<O, S>(
  ctx: PrimitiveContext<O, S>,
  options: RovingFocusOptions<S>,
): RovingFocus {
  const { store } = ctx;
  const skipDisabled = options.skipDisabled ?? true;
  const remember = options.remember ?? true;
  const entries = new Map<string, Entry>();
  // The same entries in document order, sorted once and kept until one joins, leaves or moves.
  const order = createOrder<Entry>();
  const typeahead = createTypeahead();
  // The item focus was moved to last, which keeps the stop until the preferred item changes.
  let remembered: string | null = null;
  let preferred = options.preferred?.(store.get()) ?? null;
  // The item focus is in, so its unregister can tell that focus fell to <body> with it.
  let focused: HTMLElement | null = null;
  // The key a move went to before its item mounted; its register focuses it. Outside data mode
  // (a custom `move`), `pendingFrom` is the item focus left, and the stop stays on the key.
  let pending: string | null = null;
  let pendingFrom: HTMLElement | null = null;
  // Stops watching for the person moving on while a move waits for its item (UI SDK move-wait).
  let unwatchMove: (() => void) | null = null;
  const clearPending = () => {
    unwatchMove?.();
    unwatchMove = null;
    pending = null;
    pendingFrom = null;
  };
  // A move waits for its item only while the person stays put: a key, a press on the page or
  // focus going elsewhere gives it up, and focus that left the group puts the stop back.
  function awaitMove(key: string, from: Element | null, before: string | null) {
    unwatchMove?.();
    const stop = watchMoveWait(from, target => {
      if (pending !== key) return;
      clearPending();
      const inGroup = [...entries.values()].some(entry => entry.el === target);
      if (!inGroup && remembered === key) remembered = before;
      computed = undefined;
      recompute();
    });
    unwatchMove = () => {
      stop();
      unwatchMove = null;
    };
  }
  // The row a pointer went down on, so the focus it brings isn't sent on to the stop.
  let pointed: EventTarget | null = null;
  // The stop's inputs at the last data-mode recompute, which a same-input recompute skips.
  let computed:
    | { data: readonly RovingDatum[]; preferred: string | null; remembered: string | null }
    | undefined;
  let indexes: { data: readonly RovingDatum[]; at: Map<string, number> } | undefined;
  // focusin bubbles through nested items (tree rows): the innermost, which hears it first, is it.
  const heard = new WeakSet<Event>();
  const onPointerDown = (event: PointerEvent) => {
    pointed = event.target;
  };
  const onFocusIn = (event: FocusEvent, el: HTMLElement) => {
    if (heard.has(event)) return;
    heard.add(event);
    focused = el;
    const byPointer = pointed instanceof Node && focused.contains(pointed);
    pointed = null;
    clearPending();
    if (enterStop(event, byPointer)) return;
    // Focus that came another way (a click, `el.focus()`) also makes the item the one focused last.
    // A group that doesn't remember holds it only while focus stays (`onFocusOut` forgets it), so a
    // click that doesn't move the stop, like a radio in a read-only group, still lets Tab leave.
    for (const [key, entry] of entries) {
      if (entry.el !== focused) continue;
      if (!focusable(entry)) return;
      remembered = key;
      if (store.get()[options.key] !== key) setStop(key);
      return;
    }
  };
  // A blur while still in the document is focus moving on; a removed node keeps the mark.
  const onFocusLeave = (event: FocusEvent) => {
    if (focused?.isConnected && focused === event.currentTarget) focused = null;
  };

  const focusable = (entry: Entry | { disabled?: boolean; focusable?: boolean }) => {
    const item = 'item' in entry ? entry.item : entry;
    return !(skipDisabled && item.disabled && !item.focusable);
  };
  const data = () => options.items?.();
  const indexOf = (list: readonly RovingDatum[], key: string) => {
    if (indexes?.data !== list) {
      indexes = { data: list, at: new Map(list.map((d, i) => [d.key, i])) };
    }
    return indexes.at.get(key) ?? -1;
  };
  const inData = (key: string) => {
    const list = data();
    return list !== undefined && indexOf(list, key) !== -1;
  };
  // Every item in order: the data with the mounted rows' elements, else the mounted rows.
  const rows = (): Row[] => {
    const list = data();
    if (!list) return ordered().map(([key, { el, item }]) => ({ key, el, ...item }));
    return list.map(datum => {
      const entry = entries.get(datum.key);
      return {
        key: datum.key,
        el: entry?.el,
        disabled: Boolean(datum.disabled),
        // Read when typeahead asks: a datum's label may walk its option's text.
        get label() {
          return datum.label ?? entry?.item.label;
        },
      };
    });
  };
  // Document order, kept by `createOrder` instead of sorted on every key; detached elements go
  // last in registration order, since their compareDocumentPosition is implementation-specific.
  const ordered = (): [string, Entry][] => {
    const list = order.list();
    const all: [string, Entry][] = list.map(entry => [entry.key, entry]);
    if (list.length < entries.size) {
      for (const entry of entries.values()) if (!entry.el.isConnected) all.push([entry.key, entry]);
    }
    return all;
  };
  // `options.key` names a `string | null` field of the state, read and written by name.
  const getStop = () => {
    const stop = prop(store.get(), options.key);
    return typeof stop === 'string' ? stop : null;
  };
  const setStop = (stop: string | null) =>
    store.set(fieldEntry<S, string | null>(options.key, stop));

  // The registered, focusable item that holds focus right now, if any.
  function focusedKey() {
    if (!focused?.isConnected || !focused.contains(document.activeElement)) return null;
    for (const [key, entry] of entries) if (entry.el === focused && focusable(entry)) return key;
    return null;
  }

  function recompute() {
    const list = data();
    if (list) {
      if (
        computed?.data === list &&
        computed.preferred === preferred &&
        computed.remembered === remembered
      ) {
        return;
      }
      computed = { data: list, preferred, remembered };
      setStop(
        rovingStop(
          list.map(datum => ({
            key: datum.key,
            disabled: Boolean(datum.disabled),
            focusable: focusable(datum),
            preferred: datum.key === preferred,
          })),
          remembered,
        ),
      );
      return;
    }
    // A custom move's target that hasn't mounted keeps the stop, whatever registers or leaves.
    if (pending !== null) return setStop(pending);
    const candidates: RovingCandidate[] = ordered().map(([key, entry]) => ({
      key,
      disabled: entry.item.disabled,
      focusable: focusable(entry),
      preferred: key === preferred,
    }));
    setStop(rovingStop(candidates, remembered));
  }

  // Whether the group is connected; until it is, `sync` on connect computes the stop.
  let connected = false;

  function sync() {
    const next = options.preferred?.(store.get()) ?? null;
    if (next !== preferred) {
      preferred = next;
      // Focus stays where it is (a press of the focused item), so the stop stays with it.
      remembered = focusedKey();
    }
    // With no items yet, keep a stop the primitive's state may have computed from data.
    if (entries.size || data()) recompute();
  }
  // Catch up with changes made while disconnected (or before the first connect), then follow.
  ctx.onConnect(() => {
    connected = true;
    sync();
    const unsubscribe = store.subscribe(sync);
    // New data with no state change (a key dropped): the stop follows without a key press.
    const unlisten = ctx.onOptions(() => {
      if (data()) recompute();
    });
    return () => {
      connected = false;
      unsubscribe();
      unlisten();
      clearPending();
    };
  });

  // Focus left the group: forget the item it was on.
  function onFocusOut(event: FocusEvent) {
    const to = event.relatedTarget;
    if (to instanceof Node && [...entries.values()].some(entry => entry.el.contains(to))) return;
    remembered = null;
    recompute();
  }

  // The focused item unmounted: once the commit is done, put focus on the new stop, unless
  // something else took focus meanwhile. Data mode: a target whose row isn't mounted is revealed
  // and focused once it registers (`moveTo`), so focus doesn't stay on <body>.
  function recoverFocus(fallback?: string) {
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    const list = data();
    // A mounted target, or in data mode an unmounted one still in the data.
    const reachable = (key: string) => {
      const entry = entries.get(key);
      if (entry?.el.isConnected) return focusable(entry);
      const datum = list?.[indexOf(list, key)];
      return datum !== undefined && focusable(datum);
    };
    // ponytail: one level only; a removed fallback falls through to the stop, not to its own fallback.
    const stop = getStop();
    const target = fallback !== undefined && reachable(fallback) ? fallback : stop;
    if (target !== null && reachable(target)) moveTo(target, entries.get(target)?.el);
  }

  // Focus came into the group from outside, not by a pointer, onto a row other than the stop, while
  // the stop's row is not mounted (data mode): it goes on to the stop once that row mounts (#15).
  function enterStop(event: FocusEvent, byPointer: boolean) {
    if (byPointer || !data()) return false;
    const from = event.relatedTarget;
    if (from instanceof Node && [...entries.values()].some(entry => entry.el.contains(from))) {
      return false;
    }
    const stop = getStop();
    if (stop === null || entries.has(stop) || !inData(stop)) return false;
    moveTo(stop, undefined, event);
    return true;
  }

  // A key press, `focus()` or a recovery: the consumer's window scrolls to it (`reveal`), and a
  // row that isn't mounted takes focus once it registers.
  function moveTo(key: string, el: HTMLElement | undefined, event?: Event) {
    const before = remembered;
    remembered = key;
    setStop(key);
    options.reveal?.(key, { index: index(key), event });
    if (el?.isConnected) {
      clearPending();
      el.focus();
    } else if (data()) {
      pending = key;
      awaitMove(key, document.activeElement, before);
    }
  }

  function index(key: string) {
    const list = data();
    if (list) return indexOf(list, key);
    return ordered().findIndex(([item]) => item === key);
  }

  // UI SDK `focusWhenMounted`: the pending key's row mounted. It takes focus unless focus went
  // somewhere else meanwhile (outside the group, not to <body>).
  function focusWhenMounted(key: string, el: HTMLElement) {
    if (pending !== key) return;
    queueMicrotask(() => {
      if (pending !== key || entries.get(key)?.el !== el || !el.isConnected) return;
      const active = document.activeElement;
      const away =
        active &&
        active !== document.body &&
        ![...entries.values()].some(entry => entry.el.contains(active));
      clearPending();
      if (!away) el.focus();
    });
  }

  // UI SDK `focusPending`, outside data mode: a custom move's target registered. It takes focus
  // unless focus left where the press put it (the old item, or <body> once that item is gone).
  // A microtask, so a StrictMode unregister / register pair focuses once.
  function focusPending(key: string, el: HTMLElement) {
    if (pending !== key) return;
    queueMicrotask(() => {
      if (pending !== key || entries.get(key)?.el !== el || !el.isConnected) return;
      const active = document.activeElement;
      const untouched = active === null || active === document.body || active === pendingFrom;
      clearPending();
      if (untouched) el.focus();
      else recompute();
    });
  }

  return {
    register(key, el, item) {
      const entry = { key, el, item };
      entries.set(key, entry);
      const leave = order.add(entry);
      if (!remember) el.addEventListener('focusout', onFocusOut);
      const focusIn = (event: FocusEvent) => onFocusIn(event, el);
      el.addEventListener('focusin', focusIn);
      el.addEventListener('focusout', onFocusLeave);
      el.addEventListener('pointerdown', onPointerDown);
      // Data mode: the stop comes from the data, so a row's mount changes nothing but late focus,
      // unless the data is the mounted rows themselves (Listbox's engine entries, R348): a new
      // data array recomputes, the same one is skipped.
      if (data()) focusWhenMounted(key, el);
      else focusPending(key, el);
      // Items that mount before the group connects are put in order once, when it connects (like
      // UI SDK `queue`, which sorts after the last one), not again as each one joins.
      if (connected) recompute();
      return () => {
        el.removeEventListener('focusout', onFocusOut);
        el.removeEventListener('focusin', focusIn);
        el.removeEventListener('focusout', onFocusLeave);
        el.removeEventListener('pointerdown', onPointerDown);
        // A no-op when a re-bind replaced the entry.
        leave();
        // Ours: focus in an item that mounts again under its key, like an event moved to another
        // day, follows it to its new element once the commit is done.
        const followFocus = () => {
          const again = entries.get(key);
          const active = document.activeElement;
          if (!again?.el.isConnected || !focusable(again)) return false;
          if (active && active !== document.body && active.isConnected) return true;
          moveTo(key, again.el);
          return true;
        };
        // A StrictMode re-bind or a key reused by a new element may have replaced the entry.
        if (entries.get(key) !== entry) {
          if (!el.isConnected && (el.contains(document.activeElement) || focused === el)) {
            queueMicrotask(followFocus);
          }
          return;
        }
        entries.delete(key);
        if (remembered === key) remembered = null;
        // React detaches refs before it removes the node, so focus is usually still inside;
        // otherwise the node was removed first and focus fell to <body> with it.
        const hadFocus = el.contains(document.activeElement) || (focused === el && !el.isConnected);
        if (focused === el) focused = null;
        // Data mode: a row still in the data only scrolled out and keeps the stop.
        if (!data() || !inData(key)) recompute();
        if (!hadFocus) return;
        queueMicrotask(() => {
          if (followFocus()) return;
          // UI SDK `left()`: a row whose key is still in the data only scrolled out; focus stays
          // where it fell. Read after the commit, once the new data is in.
          if (data()) {
            if (inData(key)) return;
            recompute();
          } else if (pending !== null) return; // A custom move's target takes focus when it mounts.
          recoverFocus(entry.item.fallback);
        });
      };
    },
    update(key, item) {
      const entry = entries.get(key);
      if (!entry) return;
      // Pass a fresh snapshot: the slot's `update` runs every commit, so only a change recomputes.
      const changed =
        entry.item.disabled !== item.disabled || entry.item.focusable !== item.focusable;
      // A new label or fallback is read at the next key press or unmount; no recompute needed.
      entry.item = item;
      if (!changed) return;
      // Data mode: a datum may read its row's `disabled` live (Listbox's engine entries, R348), so
      // the same data array no longer means the same stop.
      computed = undefined;
      recompute();
    },
    tabIndex: (stop, key, disabled) =>
      stop === null ? (disabled ? -1 : 0) : stop === key ? 0 : -1,
    keydown(event) {
      if (event.defaultPrevented || event.altKey) return;
      // UI SDK bails only on Alt: Ctrl and ⌘ keys go to a custom `move`, which decides.
      if (!options.move && (event.ctrlKey || event.metaKey)) return;
      if (isComposing(event)) return;
      recompute();
      const all = rows();
      // `event.currentTarget` is React's root here. Only the item itself: keys typed in a
      // descendant (an input, a nested group) are not the group's.
      const at = all.findIndex(row => row.el !== undefined && row.el === event.target);
      const current = all[at];
      if (!current?.el) return;
      const rtl = getComputedStyle(current.el).direction === 'rtl';
      // Items the page hides, like one shown only in some states, are out of the keys' reach
      // (UI SDK 8636bcf7, f52f0494). A data-mode row with no element keeps today's rule.
      const reachable = (row: Row) =>
        focusable(row) && (row === current || row.el === undefined || rendered(row.el));
      if (options.move) {
        const list = all.filter(reachable);
        const mounted = list.filter(
          (row): row is Row & { el: HTMLElement } => row.el !== undefined,
        );
        const to = options.move(event, {
          from: { key: current.key, el: current.el },
          items: mounted.map(({ key, el }) => ({ key, el })),
          rtl,
        });
        const found = mounted.find(row => row.key === to);
        if (!found) {
          // A key that mounts later (R173); a registered one (disabled) or data mode is ignored.
          // ponytail: a key that never mounts keeps the stop until the person moves on (no Tab
          // stop meanwhile); add UI SDK's `late` stop if a consumer can return one.
          if (to === undefined || data() || entries.has(to)) return;
          event.preventDefault();
          const before = remembered;
          remembered = to;
          pending = to;
          pendingFrom = current.el;
          setStop(to);
          options.reveal?.(to, { index: index(to), event });
          awaitMove(to, current.el, before);
          return to;
        }
        event.preventDefault();
        if (found !== current) moveTo(found.key, found.el, event);
        return found.key;
      }
      const step =
        stepFor(event.key, options.orientation?.() ?? 'vertical', rtl) ??
        pageStep(event.key, options.page);
      if (step === undefined) {
        if (!options.typeahead?.() || !isTypeaheadKey(event)) return;
        const list = all.filter(reachable);
        const labels = list.map(row => row.label ?? (row.el ? labelOf(row.el) : ''));
        const found = list[typeahead(event.key, labels, list.indexOf(current))];
        if (!found) return;
        // The key was the search's (a repeat that stays put, or Space continuing a query).
        event.preventDefault();
        if (found === current) return;
        moveTo(found.key, found.el, event);
        return found.key;
      }
      const loop = options.loop?.() ?? false;
      const next = landing(all, at, step, loop, reachable);
      if (next === current) options.clamped?.(current.key);
      if (!next || next === current) return;
      event.preventDefault();
      moveTo(next.key, next.el, event);
      return next.key;
    },
    focus(key) {
      const list = data();
      // Data mode: the datum decides, and a key whose row isn't mounted is focused once it registers.
      const target = list ? list[indexOf(list, key)] : entries.get(key)?.item;
      if (!target || !focusable(target)) return false;
      moveTo(key, entries.get(key)?.el);
      return true;
    },
    keyOf(el) {
      for (const [key, entry] of entries) if (entry.el === el) return key;
      return;
    },
    keys: () =>
      rows()
        .filter(focusable)
        .map(row => row.key),
    index,
    typing: () => typeahead.active(),
  };
}

// The reachable row a step from `all[at]` lands on, walking from it only as far as the step goes
// (or from an end for Home and End), so a key checks the rows it steps past, not every row.
// Undefined when a step from a row that isn't reachable (a disabled item that still got focus)
// runs out of rows.
function landing(
  all: readonly Row[],
  at: number,
  step: number | 'first' | 'last',
  loop: boolean,
  reachable: (row: Row) => boolean,
): Row | undefined {
  const current = all[at];
  if (!current) return undefined;
  // A page with `loop` wraps by the reachable count, which takes every row.
  if (typeof step === 'number' && loop && Math.abs(step) !== 1) {
    const list = all.filter(reachable);
    let from = list.indexOf(current);
    if (from === -1) {
      const before = all.slice(0, at).filter(reachable).length;
      from = step > 0 ? before - 1 : before;
    }
    return list[moveIndex(from, step, list.length, loop)];
  }
  const dir = step === 'first' ? 1 : step === 'last' ? -1 : Math.sign(step);
  let left = typeof step === 'number' ? Math.abs(step) : 1;
  let index = step === 'first' ? -1 : step === 'last' ? all.length : at;
  let found: Row | undefined;
  for (let walked = 0; walked < all.length && left > 0; walked++) {
    index += dir;
    if (index < 0 || index >= all.length) {
      if (!loop || typeof step !== 'number') break;
      index = (index + all.length) % all.length;
    }
    const row = all[index];
    if (!row || !reachable(row)) continue;
    found = row;
    left--;
  }
  // Past an end without `loop`: a reachable row stops at the last one found (or stays).
  if (left > 0 && !reachable(current)) return undefined;
  return found ?? current;
}

const rendered = (el: HTMLElement) =>
  !el.closest('[inert]') &&
  (el.checkVisibility?.({ visibilityProperty: true }) ?? !el.closest('[hidden]'));
