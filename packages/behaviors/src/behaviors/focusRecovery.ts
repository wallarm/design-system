// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Focus kept in a collection when its part leaves. A focused row that's deleted, or an item inside
// a branch that collapses, would drop focus to the page; the component picks a part to take it
// instead, so a keyboard user keeps their place. `createRovingFocus` keeps its own recovery
// (`fallback`); this one is for any collection.

/**
 * A part that left the page while it held focus.
 * @experimental
 */
export interface LostFocus<Props = unknown> {
  /** The part's key. */
  key: string;
  /** The props of the part's last render. */
  props: Props;
  /** Its element, now out of the page or about to be. */
  el: HTMLElement;
}

/**
 * What `createFocusRecovery` returns.
 * @experimental
 */
export interface FocusRecovery<Props = unknown> {
  /** Tracks a bound part. Call it from the slot's `bind` and return its cleanup. */
  bind(el: HTMLElement, part: { key: string; props: Props }): () => void;
}

/**
 * How `createFocusRecovery` picks where focus goes.
 * @experimental
 */
export interface FocusRecoveryOptions<Props = unknown> {
  /** The element to focus instead of a part that left with focus, or nothing to let focus go. */
  fallback: (lost: LostFocus<Props>) => HTMLElement | null | undefined;
}

/**
 * Keeps focus in a collection when the part that holds it leaves the page. Call it once in `api`,
 * and `bind` each part from its slot's `bind`. When a bound part leaves with focus inside it, or
 * focus fell to the page from it, `fallback` names the element to focus instead, a microtask
 * later, once the framework is done removing. Nested parts work: focus belongs to the innermost
 * bound part around it.
 *
 * ```ts
 * const recovery = createFocusRecovery<ItemProps>({
 *   fallback: lost => ctx.element('item', lost.props.parent),
 * });
 * // In the item slot:
 * bind: (el, part) => part.api.recovery.bind(el, part),
 * ```
 * @experimental
 */
export function createFocusRecovery<Props = unknown>(
  options: FocusRecoveryOptions<Props>,
): FocusRecovery<Props> {
  const bound = new WeakMap<Element, unknown>();
  // The bound element that held focus last, until focus leaves it for good.
  let holder: HTMLElement | null = null;

  const innermost = (node: EventTarget | null) => {
    for (let el = node instanceof Element ? node : null; el; el = el.parentElement) {
      if (bound.has(el)) return el;
    }
    return null;
  };

  return {
    bind(el, part) {
      const doc = el.ownerDocument;
      bound.set(el, part);
      if (innermost(doc.activeElement) === el) holder = el;
      const focusin = (event: FocusEvent) => {
        if (innermost(event.target) === el) holder = el;
      };
      // Focus moving elsewhere lets go, unless the element left the page, which some browsers
      // report as a blur too.
      const focusout = () =>
        queueMicrotask(() => {
          if (holder === el && el.isConnected && !el.contains(doc.activeElement)) holder = null;
        });
      el.addEventListener('focusin', focusin);
      el.addEventListener('focusout', focusout);
      return () => {
        el.removeEventListener('focusin', focusin);
        el.removeEventListener('focusout', focusout);
        bound.delete(el);
        const active = doc.activeElement;
        const held = el.contains(active) || (holder === el && (!active || active === doc.body));
        if (holder === el) holder = null;
        if (!held) return;
        const lost = { key: part.key, props: part.props, el };
        queueMicrotask(() => {
          const now = doc.activeElement;
          // Bound again meanwhile with focus still inside, like StrictMode's second mount or an
          // item whose value changed: it keeps focus.
          if (bound.has(el) && el.contains(now)) return;
          // Something else took focus meanwhile, like a dialog the removal opened.
          if (now && now !== doc.body && now.isConnected && !el.contains(now)) return;
          const target = options.fallback(lost);
          if (target?.isConnected) target.focus({ preventScroll: true });
        });
      };
    },
  };
}
