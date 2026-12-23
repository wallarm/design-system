// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Focus that follows an element a framework moves or renders anew, and focus an open popup keeps
// when the element holding it is removed, disabled, hidden or made inert.
// Porting note: `keepFocusInside` is the focus-lost watch of `foundation/popups/popup.ts` (318b39bb).

import { moveFocus } from '../../kernel/modality';
import { viewOf } from '../../kernel/narrow';

// `closest` across shadow roots, and the focused element inside them.
function composedClosest(node: Element, selector: string) {
  for (let el: Element | null = node; el; ) {
    const found = el.closest(selector);
    if (found) return found;
    const root = el.getRootNode();
    el = root instanceof ShadowRoot ? root.host : null;
  }
  return null;
}

/** Whether `parent` holds `node`, across the shadow roots between them. */
export function composedContains(parent: Node, node: Node) {
  for (let current: Node | null = node; current; ) {
    if (parent.contains(current)) return true;
    const root = current.getRootNode();
    current = root instanceof ShadowRoot ? root.host : null;
  }
  return false;
}

/** The focused element of `doc`, inside shadow roots too. */
export function activeElement(doc: Document) {
  let active = doc.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

/**
 * Whether focus on `active` is lost: it is the page, gone, disabled, inert or hidden. Chrome moves
 * focus off a disabled, inert or hidden element only a frame later.
 * @experimental
 */
function focusLost(active: Element): boolean {
  return (
    active === active.ownerDocument.body ||
    !active.isConnected ||
    active.matches(':disabled') ||
    composedClosest(active, '[inert]') !== null ||
    active.checkVisibility?.({ visibilityProperty: true }) === false
  );
}

/**
 * Focuses the element `element()` returns if focus fell to the page, or
 * sits where it can't stay or on an ancestor of the element, a microtask and
 * a task from now. A focused element that a framework moves,
 * or renders as a new element in another place, loses focus: React puts it
 * back after its commit, plain DOM code doesn't, and other frameworks render
 * a microtask later, or a task later. Call it after a keyboard move.
 * @stable
 */
function keepFocus(element: () => HTMLElement | undefined) {
  const restore = () => {
    const el = element();
    const active = el && activeElement(el.ownerDocument);
    // Safari gives a clicked button's focus to its nearest focusable ancestor.
    if (el && active !== el && (!active || focusLost(active) || active.contains(el))) {
      el.focus();
    }
  };
  queueMicrotask(restore);
  setTimeout(restore);
}

// A submenu renders inside its parent's content, so only the innermost
// popup takes a focus event, and the parent never pulls focus out of it.
const claimedFocus = new WeakSet<Event>();
const claim = (event: Event) => {
  if (claimedFocus.has(event)) return false;
  claimedFocus.add(event);
  return true;
};

/**
 * Keeps focus in an open popup when the element inside it that has focus is removed, disabled,
 * hidden or made inert: focus would fall to the page, so `el` takes it, a task later, so a list
 * that recovers focus to an item of its own goes first. Only a change around the focused element
 * makes it check, so positioning the popup never forces a style read. `createReturnFocus` binds it
 * for every overlay. Returns a cleanup.
 * @experimental
 */
function keepFocusInside(el: HTMLElement, open: () => boolean): () => void {
  const Observer = el.ownerDocument.defaultView?.MutationObserver;
  if (!Observer) return () => undefined;
  let focused: Element | undefined;
  let recovering: ReturnType<typeof setTimeout> | undefined;
  const recover = (from: Element) => {
    clearTimeout(recovering);
    recovering = setTimeout(() => {
      const active = activeElement(el.ownerDocument);
      if (open() && el.isConnected && focusLost(from) && (!active || focusLost(active))) {
        moveFocus(el);
      }
    });
  };
  // Firefox and Safari fire no focusout for a focused element that's removed, disabled, hidden or
  // made inert.
  const lost = new Observer(records => {
    if (!focused) return;
    const target = focused;
    const around = records.some(
      record =>
        record.type === 'attributes' &&
        record.target !== el &&
        composedContains(record.target, target),
    );
    if (!focused.isConnected || (around && focusLost(focused))) {
      recover(focused);
      focused = undefined;
    }
  });
  const watched = { childList: true, subtree: true, attributes: true };
  const track = (target: Element) => {
    focused = target;
    for (
      let root = target.getRootNode();
      root instanceof ShadowRoot && root !== el.getRootNode();
      root = root.host.getRootNode()
    ) {
      lost.observe(root, watched);
    }
  };
  lost.observe(el, watched);
  // A field can focus as the content mounts, like with React's `autoFocus`.
  const current = activeElement(el.ownerDocument);
  if (current && composedContains(el, current)) track(current);
  // The element the focus event is about, inside shadow roots too.
  const origin = (event: FocusEvent) => {
    const [first] = event.composedPath();
    return first instanceof viewOf(el).Element ? first : undefined;
  };
  const focusin = (event: FocusEvent) => {
    const from = claim(event) && origin(event);
    if (from) track(from);
  };
  const focusout = (event: FocusEvent) => {
    if (!claim(event)) return;
    focused = undefined;
    const from = origin(event);
    if (!event.relatedTarget && from) recover(from);
  };
  el.addEventListener('focusin', focusin);
  el.addEventListener('focusout', focusout);
  return () => {
    el.removeEventListener('focusin', focusin);
    el.removeEventListener('focusout', focusout);
    lost.disconnect();
    clearTimeout(recovering);
  };
}

export { focusLost, keepFocus, keepFocusInside };
