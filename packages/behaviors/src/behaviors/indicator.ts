// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { layoutBox } from './layout';

/**
 * The item under a mouse or pen, for an indicator that follows hover while
 * `enabled()` says so. `itemOf` finds the item an event's target is in, or
 * none. Disabled items are passed over. `listen` moves the listeners to the
 * current list, and `stop` removes them.
 */
function trackHover(options: {
  list: () => HTMLElement | null | undefined;
  itemOf: (target: Element) => HTMLElement | null | undefined;
  enabled: () => boolean;
  onChange: () => void;
}) {
  let hovered: HTMLElement | undefined;
  let listened: HTMLElement | undefined;
  const set = (item: HTMLElement | undefined) => {
    if (item !== hovered) {
      hovered = item;
      options.onChange();
    }
  };
  const over = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || !options.enabled()) {
      return;
    }
    const item = options.itemOf(event.target as Element);
    if (item && !item.matches('[disabled], [aria-disabled="true"]')) {
      set(item);
    }
  };
  const leave = () => set(undefined);
  const stop = () => {
    listened?.removeEventListener('pointerover', over);
    listened?.removeEventListener('pointerleave', leave);
    listened = undefined;
  };
  return {
    hovered: () =>
      options.enabled() && hovered && listened?.contains(hovered) ? hovered : undefined,
    listen() {
      const list = options.list() ?? undefined;
      if (list === listened) {
        return;
      }
      stop();
      hovered = undefined;
      list?.addEventListener('pointerover', over);
      list?.addEventListener('pointerleave', leave);
      listened = list;
    },
    stop,
  };
}

/**
 * What `bindIndicator` takes.
 * @experimental
 */
interface IndicatorOptions {
  /** The element the items are in, and the indicator is positioned in. */
  list: () => HTMLElement | null | undefined;
  /** The item the indicator covers, like the selected tab. */
  active: () => HTMLElement | null | undefined;
  /** Matches the items in the list. */
  itemSelector: string;
  /** Calls `listener` whenever the active item or the items change. Returns a cleanup. */
  subscribe: (listener: () => void) => () => void;
  /** Places the indicator on the active item's box inside the list, or hides it without one. */
  write: (box: ReturnType<typeof layoutBox> | undefined) => void;
  /**
   * Whether the indicator follows the item under the pointer, back to the active one when the
   * pointer leaves the list.
   */
  followHover: () => boolean;
}

/**
 * Keeps an indicator over a list's active item, like the selected tab, without
 * a render: measures the item against the list once they bind, whenever
 * `subscribe` calls back, and whenever the list or an item changes size, and
 * hands the box to `write`. Returns a cleanup.
 *
 * ```ts
 * indicator: {
 *   bind: (el, { api, store }) =>
 *     bindIndicator({
 *       list: () => el.parentElement,
 *       active: () => api.itemElement(store.get().value),
 *       itemSelector: '[role="tab"]',
 *       subscribe: store.subscribe,
 *       followHover: () => false,
 *       write: box => {
 *         el.hidden = !box;
 *         if (box) Object.assign(el.style, { left: `${box.left}px`, width: `${box.width}px` });
 *       },
 *     }),
 * },
 * ```
 * @experimental
 */
function bindIndicator(options: IndicatorOptions) {
  const update = () => {
    const list = options.list();
    // A list an ancestor hides measures as an empty box. The last one stays,
    // so showing it again doesn't animate from nothing.
    if (list?.checkVisibility?.() === false) {
      return;
    }
    const item = hover.hovered() ?? options.active();
    options.write(item && list ? layoutBox(item, list) : undefined);
  };
  const hover = trackHover({
    list: options.list,
    itemOf: target => {
      const item = target.closest<HTMLElement>(options.itemSelector);
      return item && options.list()?.contains(item) ? item : undefined;
    },
    enabled: options.followHover,
    onChange: update,
  });
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update);
  // The watched set holds what it watches, so items that left leave it, or they stay alive.
  const observed = new Set<Element>();
  // Ours: stopped before the first measure (StrictMode binds twice), which would watch again.
  let stopped = false;
  const remeasure = () => {
    if (stopped) return;
    const list = options.list();
    const targets = new Set(list ? [list, ...list.querySelectorAll(options.itemSelector)] : []);
    for (const target of observed) {
      if (!targets.has(target)) {
        observed.delete(target);
        observer?.unobserve(target);
      }
    }
    for (const target of targets) {
      if (observed.has(target)) {
        continue;
      }
      observed.add(target);
      observer?.observe(target);
    }
    hover.listen();
    update();
  };
  const unsubscribe = options.subscribe(remeasure);
  // A new `dir` moves every item to the other side without resizing one.
  const flips = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(update);
  // A list still in a template's inert document, before it's in the page,
  // watches the page's document, where its `dir` will change.
  const list = options.list();
  const root = list && (list.ownerDocument.documentElement ?? globalThis.document?.documentElement);
  if (root) {
    flips?.observe(root, { attributeFilter: ['dir'], subtree: true });
  }
  // Items bind in the same commit. Measure once they have.
  queueMicrotask(remeasure);
  return () => {
    stopped = true;
    unsubscribe();
    observer?.disconnect();
    flips?.disconnect();
    hover.stop();
  };
}

export { bindIndicator, type IndicatorOptions };
