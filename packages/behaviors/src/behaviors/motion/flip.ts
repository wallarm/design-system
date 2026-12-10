// Items that change place slide there instead of jumping: measure them before
// a change (First), let the page render it (Last), then animate each one from
// where it was (Invert) to where it is (Play).
import { reducedMotion } from '../drag-and-drop/dragPreview';

/**
 * How `createFlip` animates.
 * @experimental
 */
type FlipOptions = {
  /** How long a slide runs, in milliseconds. @defaultValue 150 */
  duration?: number;
};

/**
 * Slides items to their new places after a reorder, like a sortable list's siblings making room
 * for a drag. `snapshot` the items, keyed, before the state changes; `play` them after the page
 * rendered it, like from the root slot's `update` with `track` on the order. An item that moved
 * animates from its old box to its new one, also when it was mounted again under the same key, as
 * a card moved to another column is. With reduced motion nothing animates:
 *
 * ```ts
 * const flip = createFlip()
 * const items = () => [...ctx.parts()].filter(p => p.slot === 'item').map(p => [p.key, p.el])
 * // before the change: flip.snapshot(items())
 * // root slot: track: state => state.order, update: (_el, { api }) => api.flip.play(api.items())
 * ```
 * @experimental
 */
function createFlip(options: FlipOptions = {}) {
  let first = new Map<unknown, DOMRect>();
  const running = new WeakMap<Element, Animation>();

  return {
    /** Remembers where each item is now, as it shows (mid-slide too). */
    snapshot(items: Iterable<readonly [unknown, Element]>) {
      first = new Map();
      for (const [key, el] of items) first.set(key, el.getBoundingClientRect());
    },
    /** Slides each remembered item from its old box to where it is now, and forgets them. */
    play(items: Iterable<readonly [unknown, Element]>) {
      const before = first;
      first = new Map();
      if (!before.size || reducedMotion()) return;
      for (const [key, el] of items) {
        const from = before.get(key);
        const html = el as HTMLElement;
        if (!from || typeof html.animate !== 'function') continue;
        running.get(el)?.cancel();
        const to = el.getBoundingClientRect();
        const dx = from.left - to.left;
        const dy = from.top - to.top;
        if (!dx && !dy) continue;
        running.set(
          el,
          html.animate([{ transform: `translate3d(${dx}px, ${dy}px, 0)` }, { transform: 'none' }], {
            duration: options.duration ?? 150,
            easing: 'cubic-bezier(0.2, 0, 0, 1)',
          }),
        );
      }
    },
  };
}

/** @experimental */
type Flip = ReturnType<typeof createFlip>;

export { createFlip, type Flip, type FlipOptions };
