// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Keeps Tab inside one or more containers, wrapping from the last tabbable to the first, and
// pulls focus back when it leaves. Traps stack: the newest one is in charge.
// Porting note: the Tab wrap is UI SDK's `trap` Tab mode (`popup.ts` keydown). The one-frame
// activation, the `focusin` pull-back and the trap stack follow Zag's focus trap. `guardFrames` is
// UI SDK's `popups/frame-guards.ts` (1db765ac, ff207805) at c0159a7b, over the trap's containers.

import { isRecord, prop, shared, viewOf } from '../../kernel/narrow';
import {
  initialFocus as firstFocus,
  focusInto,
  isTabbable,
  positiveTabStops,
  radioGroup,
  tabbables,
} from './tabbable';

/** @experimental */
export interface TrapFocusOptions {
  /**
   * Focus on activation when focus is not already inside a container. Default (`null`):
   * initialFocus(containers()[0]). `false` leaves focus where it is at activation; focus that later
   * leaves goes back to the default.
   */
  initialFocus?: () => HTMLElement | null | false;
  /**
   * More nodes that count as inside for the focusin pull-back, like a logical child layer.
   * Containers and persistent layers (toast regions) always count.
   */
  contains?: (node: Node) => boolean;
  /** Runs at activation (the rAF) with the element focused just before it; the dialog records its return-focus fallback here. */
  onActivate?: (focusedBefore: Element | null) => void;
}

interface TrapEntry {
  containers(): readonly (HTMLElement | null)[];
}

// The record is the protocol between package copies: change its shape only with a new key.
// Only the newest trap acts; the ones below wait until it is released.
const realm = shared(
  'wds.focusTrap@1',
  (value): value is { traps: TrapEntry[] } => isRecord(value) && Array.isArray(value.traps),
  (): { traps: TrapEntry[] } => ({ traps: [] }),
);

// Persistent layers (`bindPersistentLayer` in layers.ts) live in the layers realm.
function inPersistentLayer(node: Node) {
  const persistent = prop(prop(globalThis, Symbol.for('wds.layers@1')), 'persistent');
  return (
    persistent instanceof Set &&
    Array.from(persistent).some(
      (el: unknown) => el instanceof viewOf(node).Node && el.contains(node),
    )
  );
}

// A container can be a stop itself, like a Tour target that is a button.
const stopsIn = (box: HTMLElement) => (isTabbable(box) ? [box, ...tabbables(box)] : tabbables(box));

const guardStyle = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;outline:none';

// Tab inside an iframe moves focus in the iframe's document, where a focus
// trap can't hear it, and out of its ends to the page or the browser. While
// an iframe in a container has focus, a stop on each side takes that Tab back.
function guardFrames(
  doc: Document,
  boxes: () => HTMLElement[],
  trapping: () => boolean,
  focus: (to: HTMLElement | undefined) => void,
) {
  let frame: HTMLIFrameElement | undefined;
  let guards: HTMLElement[] = [];
  const remove = () => {
    for (const guard of guards) guard.remove();
    guards = [];
    frame = undefined;
  };
  const guard = () => {
    const el = doc.createElement('span');
    el.tabIndex = 0;
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = guardStyle;
    return el;
  };
  const view = doc.defaultView ?? window;
  const watch = () => {
    const active = doc.activeElement;
    if (
      guards.length ||
      !trapping() ||
      !(active instanceof view.HTMLIFrameElement) ||
      !boxes().some(box => box.contains(active))
    ) {
      return;
    }
    frame = active;
    const before = guard();
    const after = guard();
    guards = [before, after];
    frame.before(before);
    frame.after(after);
  };
  // Focus moving into an iframe blurs the window and moves no focus in it.
  // Some browsers point activeElement at the iframe only after the blur, and
  // some fire no blur on a window without system focus.
  const later = () => {
    watch();
    setTimeout(watch);
  };
  const onFocus = (event: FocusEvent) => {
    const side = guards.findIndex(el => el === event.target);
    const from = frame;
    remove();
    if (side < 0 || !from) return;
    const stops = boxes().flatMap(stopsIn);
    const step = side === 0 ? -1 : 1;
    focus(stops.at((stops.indexOf(from) + step) % stops.length) ?? boxes()[0]);
  };
  view.addEventListener('blur', later);
  doc.addEventListener('focusout', later);
  doc.addEventListener('focusin', onFocus, true);
  return () => {
    view.removeEventListener('blur', later);
    doc.removeEventListener('focusout', later);
    doc.removeEventListener('focusin', onFocus, true);
    remove();
  };
}

// `node` is a node of a container's own document (an event target may be any).
const within = (entry: TrapEntry, node: unknown) =>
  entry.containers().some(el => !!el && node instanceof viewOf(el).Node && el.contains(node));

/**
 * True when the node is inside a container of any trap on the `wds.focusTrap@1` stack (Zag `isSafeToOverrideFocus`).
 * @experimental
 */
export function insideActiveTrap(node: Node | null): boolean {
  return realm.traps.some(entry => within(entry, node));
}

/**
 * Keeps focus inside `containers` (in Tab order, wrapping at the ends) from one frame after the
 * call until the returned release. Return focus is the caller's job.
 * @experimental
 */
export function trapFocus(
  containers: () => readonly (HTMLElement | null)[],
  options: TrapFocusOptions = {},
): () => void {
  const entry: TrapEntry = { containers };
  // Traps already active at call time stay below this one, whatever their containers.
  const older = new Set(realm.traps);
  const list = () => containers().filter((el): el is HTMLElement => !!el);
  const start = (activating = false) => {
    const first = list()[0];
    const chosen = options.initialFocus?.();
    if (chosen === false && activating) return null;
    return chosen || (first ? firstFocus(first) : null);
  };
  let doc = document;
  let last: HTMLElement | SVGElement | null = null;
  // An element that can take focus, of the trap's document.
  const focusable = (el: unknown): el is HTMLElement | SVGElement => {
    const view = doc.defaultView ?? window;
    return el instanceof view.HTMLElement || el instanceof view.SVGElement;
  };
  let released = false;
  let unguard: (() => void) | undefined;
  const top = () => realm.traps.at(-1) === entry;
  // Like Tab, focus that lands on a text field selects its text (UI SDK af0d8464). Ours: every
  // input, and an expanded combobox too, as Zag's `tryFocus`.
  const selectText = (el: Element) => {
    if (el instanceof viewOf(el).HTMLInputElement && doc.activeElement === el) el.select();
  };
  const focus = (to: HTMLElement | SVGElement | null | undefined) => {
    if (!to || to === doc.activeElement) return;
    to.focus({ preventScroll: true });
    selectText(to);
  };

  const keydown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || !top() || !within(entry, event.target)) return;
    const boxes = list();
    const stops = boxes.flatMap(stopsIn);
    const first = stops[0];
    const end = stops.at(-1);
    const active = doc.activeElement;
    // Where the focused element is in `list`, -1 when it isn't.
    const indexIn = (list: readonly Element[]) => (active ? list.indexOf(active) : -1);
    // On a container that is not a stop itself, like the content with tabindex -1.
    const onBox = indexIn(boxes) >= 0 && indexIn(stops) < 0;
    const atStart = !first || active === first || onBox;
    const atEnd = !end || active === end;
    const go = (to: HTMLElement | undefined) => {
      event.preventDefault();
      focus(to);
    };
    // The browser visits every positive tabindex in the page before the rest,
    // so the trap steps onto and off them itself. Between the others, and into
    // shadow roots, Tab moves natively.
    const ahead = boxes
      .flatMap(box => positiveTabStops(stopsIn(box), box))
      .sort((a, b) => a.tabIndex - b.tabIndex);
    if (ahead.length) {
      const order = [...ahead, ...stops.filter(el => !ahead.includes(el))];
      const index = indexIn(order);
      const next = onBox
        ? order.at(event.shiftKey ? -1 : 0)
        : order.at((index + (event.shiftKey ? -1 : 1)) % order.length);
      const crossing = indexIn(ahead) >= 0 || (!!next && ahead.includes(next));
      const shadow = active?.shadowRoot;
      const entersShadow = !event.shiftKey && !!shadow && tabbables(shadow).length > 0;
      if (!onBox && (index < 0 || !crossing || entersShadow)) return;
      return go(next);
    }
    if (event.shiftKey ? atStart : atEnd) {
      return go((event.shiftKey ? end : first) ?? boxes[0]);
    }
    const index = indexIn(stops);
    // Inside a shadow root activeElement is the host; Tab moves natively there.
    if (index < 0 && active && !active.shadowRoot) {
      // A focused node that is not a stop, like a title with tabindex -1 from initialFocus: the
      // stop after or before it, wrapping (Zag `findNextNavNode`); native Tab could leave.
      // ponytail: document order over `stops`, exact for one container; Tour's two may misorder.
      const after = stops.findIndex(
        el => active.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
      const at = after < 0 ? stops.length : after;
      return go((event.shiftKey ? stops[at - 1] : stops[at]) ?? (event.shiftKey ? end : first));
    }
    const next = stops[index + (event.shiftKey ? -1 : 1)];
    if (next) {
      // From one container to the next (Tour: content, then target), wherever each sits.
      const boxOf = (el: Element) => boxes.find(box => box.contains(el));
      // WebKit and Firefox skip a radio group whose checked radio is behind
      // the trap, so the trap steps into such a group itself.
      const group = next instanceof HTMLInputElement && next.checked ? [] : radioGroup(next);
      const skipped = group.some(radio => radio.checked) && indexIn(group) < 0;
      if (skipped || (active && boxOf(active) !== boxOf(next))) return go(next);
    }
    // Safari's default Tab moves only between text fields, so from the last
    // one it skips the buttons after it and lands on the body.
    setTimeout(() => {
      const now = doc.activeElement;
      if (
        !released &&
        top() &&
        !(now && (within(entry, now) || inPersistentLayer(now) || options.contains?.(now)))
      ) {
        focus((event.shiftKey ? end : first) ?? boxes[0]);
      }
    });
  };

  // Zag's pull-back: focus that lands outside goes back to the last node focused inside.
  const focusin = (event: FocusEvent) => {
    if (!top()) return;
    const { target } = event;
    if (!(target instanceof (doc.defaultView ?? window).Node)) return;
    if (within(entry, target)) {
      if (focusable(target)) last = target;
      return;
    }
    if (inPersistentLayer(target) || options.contains?.(target)) return;
    const to = last?.isConnected && within(entry, last) ? last : start();
    focus(to);
  };

  const frame = requestAnimationFrame(() => {
    if (released) return;
    doc = list()[0]?.ownerDocument ?? document;
    options.onActivate?.(doc.activeElement);
    // Below a logical child whose frame ran first in the same commit (React binds the child's ref
    // first), as layers.ts `stack()` orders layers.
    const child = realm.traps.findIndex(other => {
      if (older.has(other)) return false;
      const boxes = other.containers().filter(el => !!el);
      return boxes.length > 0 && boxes.every(el => options.contains?.(el));
    });
    realm.traps.splice(child < 0 ? realm.traps.length : child, 0, entry);
    doc.addEventListener('keydown', keydown, true);
    doc.addEventListener('focusin', focusin, true);
    unguard = guardFrames(doc, list, top, to => focus(to));
    if (top() && !within(entry, doc.activeElement)) {
      const to = start(true);
      if (to) {
        focusInto(list()[0] ?? to, to);
        selectText(to);
      }
    }
    const active = doc.activeElement;
    if (within(entry, active) && focusable(active)) last = active;
  });

  return () => {
    if (released) return;
    released = true;
    cancelAnimationFrame(frame);
    const at = realm.traps.indexOf(entry);
    if (at !== -1) realm.traps.splice(at, 1);
    doc.removeEventListener('keydown', keydown, true);
    doc.removeEventListener('focusin', focusin, true);
    unguard?.();
  };
}
