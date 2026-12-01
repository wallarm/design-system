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

/** The pending exit of each leaving content: its cancel. */
const exits = new WeakMap<HTMLElement, () => void>();
export const stopExit = (el: HTMLElement) => {
  exits.get(el)?.();
  exits.delete(el);
};

/**
 * A slot's `update` for a part with its own presence: after each render, a part that shows
 * `data-state="closed"` stays until its exit animation ends, then `key` goes false. Read from the
 * DOM: with `open` controlled, the store catches up only after this runs.
 */
export function presenceUpdate<K extends string>(key: K) {
  return (el: HTMLElement, ctx: { store: Store<Record<K, boolean>> }) => {
    if (el.getAttribute('data-state') !== 'closed') stopExit(el);
    else if (!exits.has(el)) {
      // With nothing animating, `done` runs inside `whenExitEnds`: nothing is left pending.
      let ended = false;
      const cancel = whenExitEnds(el, () => {
        ended = true;
        exits.delete(el);
        ctx.store.set({ [key]: false } as Record<K, boolean>);
      });
      if (!ended) exits.set(el, cancel);
    }
  };
}

/** A content slot's `update`: the content stays mounted (`mounted`) until its exit animation ends. */
export const contentUpdate = presenceUpdate('mounted');
