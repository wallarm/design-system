import { whenExitEnds } from '../behaviors/presence';
import type { Store } from '../kernel/types';

/** The state an overlay primitive shares: whether it is open, and whether its content is in the page. */
export interface OverlayState {
  open: boolean;
  /** The content is in the page: while open, and after a close until its exit animation ends. */
  mounted: boolean;
}

/** Runs `start` while the overlay is open; the returned cleanup stops it and listening. */
export function whileOpen(store: Store<OverlayState>, start: () => () => void) {
  let stop = store.get().open ? start() : null;
  const unsubscribe = store.subscribe(() => {
    const { open } = store.get();
    if (open && !stop) stop = start();
    else if (!open && stop) {
      stop();
      stop = null;
    }
  });
  return () => {
    unsubscribe();
    stop?.();
  };
}

/** @internal */
export interface Presence {
  /** Starts the wait on a new `data-state` of the content: its bind and each update call it. */
  see(el: HTMLElement): void;
  /** Ends it: an exit ends from `presenceUpdate`, once `mounted` is false. */
  end(open: boolean): void;
  /** Resolves once the enter or exit under way has finished; in a microtask when none is. */
  settled(): Promise<void>;
}

/** The presence of each overlay's content, by its instance store (see `trackPresence`). */
const presences = new WeakMap<object, Presence>();

/**
 * An overlay's presence: the content's bind and `contentUpdate` start it on each new `data-state`
 * of the content (an update runs only from the render after the bind); once the enter or the exit
 * has finished (after `mounted` turns false on an exit), it calls `onOpenChangeComplete` and
 * resolves the pending `settled()` promises.
 */
export function trackPresence(ctx: {
  store: Store<OverlayState>;
  options(): { onOpenChangeComplete?: (open: boolean) => void };
}): Presence {
  // The `data-state` the content showed last.
  let shown: string | null | undefined;
  let busy = false;
  let stop: (() => void) | undefined;
  let waiters: (() => void)[] = [];
  const presence: Presence = {
    see(el) {
      const state = el.getAttribute('data-state');
      if (state === shown) return;
      shown = state;
      stop?.();
      stop = undefined;
      busy = true;
      // A close ends through the exit in `presenceUpdate`, once `mounted` is false.
      if (state === 'closed') return;
      const cancel = whenExitEnds(el, () => presence.end(true));
      if (busy) stop = cancel;
    },
    end(open) {
      busy = false;
      stop = undefined;
      ctx.options().onOpenChangeComplete?.(open);
      const resolve = waiters;
      waiters = [];
      for (const settle of resolve) settle();
    },
    settled: () => (busy ? new Promise(resolve => waiters.push(resolve)) : Promise.resolve()),
  };
  presences.set(ctx.store, presence);
  return presence;
}

/** The pending exit of each leaving content: its cancel. */
const exits = new WeakMap<HTMLElement, () => void>();
export const stopExit = (el: HTMLElement) => {
  exits.get(el)?.();
  exits.delete(el);
};

/**
 * A slot's `update` for a part with its own presence: after each render, a part that shows
 * `data-state="closed"` stays until its exit animation ends, then `key` goes false. Read from the
 * DOM: with `open` controlled, the store catches up only after this runs. With `settles`, it
 * reports to the instance's `trackPresence`.
 */
export function presenceUpdate<K extends string>(key: K, settles = false) {
  return (el: HTMLElement, ctx: { store: Store<Record<K, boolean>> }) => {
    const presence = settles ? presences.get(ctx.store) : undefined;
    presence?.see(el);
    if (el.getAttribute('data-state') !== 'closed') stopExit(el);
    else if (!exits.has(el)) {
      // With nothing animating, `done` runs inside `whenExitEnds`: nothing is left pending.
      let ended = false;
      const cancel = whenExitEnds(el, () => {
        ended = true;
        exits.delete(el);
        ctx.store.set({ [key]: false } as Record<K, boolean>);
        presence?.end(false);
      });
      if (!ended) exits.set(el, cancel);
    }
  };
}

/** A content slot's `update`: the content stays mounted (`mounted`) until its exit animation ends. */
export const contentUpdate = presenceUpdate('mounted', true);
