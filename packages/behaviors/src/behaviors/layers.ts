// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Only `bindPersistentLayer`, `persistentLayers` and `keep` are UI SDK's (`platform/layers.ts`);
// the rest is the kernel's own, after Zag's dismissable layers.
// Every open overlay is a layer on one stack, shared by every copy of this
// package on the page. Layers nest through a logical parent, not the DOM, so a
// popup portaled elsewhere still counts as inside the one that opened it.
// Escape, outside presses and outside focus go to the right layer, the way
// Ark's (Zag's) dismissable layers send them.
import { isComposing } from '../kernel/events';

/** @experimental */
export type LayerPreset = 'popover' | 'tooltip' | 'dialog';
/**
 * Why a layer was dismissed, in UI SDK's words (its `LayerDismissReason`); ours adds `focus-out` and
 * `parent-close`, its logical parent closing.
 * @experimental
 */
export type LayerDismissReason = 'escape-key' | 'outside-press' | 'focus-out' | 'parent-close';

/** @experimental */
export interface LayerOptions {
  preset: LayerPreset;
  /** The primitive that opened it, like `'dialog'` or `'menu'`, for `activeLayers()`. */
  owner?: string;
  /** The layer's content. It gets `--layer-index`. */
  element: HTMLElement;
  /**
   * The logical parent; none makes a top-level layer. A getter is resolved lazily (in `owns()`,
   * the cascade and `keep`), so a parent that binds later in the same commit still counts.
   */
  parent?: Layer | null | (() => Layer | null);
  /** More nodes that count as inside, like the trigger. */
  inside?: () => readonly Element[];
  /** Default true. A popover that refuses still takes the key, like Ark's `closeOnEscape: false`. */
  dismissOnEscape?: () => boolean;
  /** Default: false for a tooltip, true otherwise. */
  dismissOnOutsidePress?: () => boolean;
  /** Default: true for a popover and a non-modal dialog, false otherwise. */
  dismissOnFocusOutside?: () => boolean;
  /** A press inside this viewport rect counts as inside (Tour spotlight ring). */
  insideRect?: () => { left: number; top: number; right: number; bottom: number } | null;
  /** A wall: the outside-press walk stops at it, and focus-outside is ignored while it is true. Default false. */
  modal?: () => boolean;
  /** Elements that mirror `--layer-index` (Zag `layerStyleTargets`), like a backdrop and a positioner. Nulls are skipped. */
  styleTargets?: () => readonly (Element | null)[];
  /** Exempts an element from this layer's inert-outside; set by a modal owner. Returns a release. */
  keep?: (el: HTMLElement) => () => void;
  /** `event` is absent for `parent-close`. */
  onDismiss(reason: LayerDismissReason, event?: Event): void;
}

/** @experimental */
export interface Layer {
  readonly preset: LayerPreset;
  /** `LayerOptions.owner`. Absent on an older copy's layer. */
  readonly owner?: string;
  /** Depth in the stack, 0-based. */
  index(): number;
  /** Its element, its `inside()` nodes, and those of every logical descendant. */
  contains(node: Node | null): boolean;
  /**
   * Idempotent. First closes its open logical descendants (`parent-close`, deepest first); one
   * that stays open is re-parented to this layer's parent.
   */
  remove(): void;
  /** Delegates to `options.keep`; a no-op release when there is none. */
  keep(el: HTMLElement): () => void;
  /**
   * Re-reads the stack now: writes `--layer-index` to every layer and its style targets, and has
   * the modals below keep them (for a target that binds after the push, or a parent getter that
   * resolves only after it).
   */
  sync(): void;
}

interface Entry extends Layer {
  readonly options: LayerOptions;
  /** Set when its parent was removed while it stayed open. Absent on an older copy's entry. */
  reparented?: { to: Layer | null };
  /** Has every modal in `below` keep its element and style targets, once per pair. Absent on an older copy's entry. */
  keepBelow?: (below: readonly Entry[]) => void;
}

interface Shared {
  /**
   * The tooltip open or waiting to close. While one is, the next opens at once and closes it:
   * Ark's warm hand-over, which has no time window of its own.
   */
  openTooltip: { close(): void } | null;
}

// The record is the protocol between package copies: change its shape only with a new key.
const realm = ((globalThis as Record<symbol, unknown>)[Symbol.for('wds.layers@1')] ??= {
  layers: [],
  shared: { openTooltip: null },
  stop: null,
}) as {
  layers: Entry[];
  shared: Shared;
  stop: (() => void) | null;
  // Added later: an older copy's record lacks them, so they are created on first use.
  persistent?: Set<Element>;
  exiting?: Set<Element>;
  /** Layers pushed so far. */
  pushed?: number;
  /** The element of the layer removed last, until the task ends. */
  closed?: HTMLElement;
  /** Hear every push and remove. */
  listeners?: Set<() => void>;
};

const persistent = () => (realm.persistent ??= new Set());
const exiting = () => (realm.exiting ??= new Set());
const changed = () => {
  for (const listener of realm.listeners ?? []) listener();
};

function parentOf(entry: Entry): Layer | null {
  if (entry.reparented) return entry.reparented.to;
  const { parent } = entry.options;
  return (typeof parent === 'function' ? parent() : parent) ?? null;
}

const descends = (entry: Entry, ancestor: Layer) => {
  for (let at = parentOf(entry); at; at = parentOf(at as Entry)) if (at === ancestor) return true;
  return false;
};

/**
 * The stack in push order, except that a layer comes below its logical descendants: a child that
 * bound first in the same commit (React binds the child's ref first) still sits above its parent,
 * so Escape reaches it first. Parents are getters, so this is read at use.
 */
function stack(): Entry[] {
  const out: Entry[] = [];
  for (const entry of realm.layers) {
    const child = out.findIndex(other => descends(other, entry));
    if (child === -1) out.push(entry);
    else out.splice(child, 0, entry);
  }
  return out;
}

const CONTAINER_ROLES = new Set([
  'menu',
  'listbox',
  'dialog',
  'grid',
  'tree',
  'region',
  'application',
]);

// Zag's controlled-element rule: an expanded `aria-controls` target with a container role and no
// `aria-modal`, like an Ark listbox portaled out of the layer, counts as inside (and its own).
function controls(root: Element, node: Node, seen: Set<string>): boolean {
  for (const controller of root.querySelectorAll('[aria-controls][aria-expanded="true"]')) {
    for (const id of controller.getAttribute('aria-controls')?.split(' ') ?? []) {
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const target = root.ownerDocument.getElementById(id);
      const role = target?.getAttribute('role');
      if (!target || !role || !CONTAINER_ROLES.has(role)) continue;
      if (target.getAttribute('aria-modal') === 'true') continue;
      if (target.contains(node) || controls(target, node, seen)) return true;
    }
  }
  return false;
}

function owns(entry: Entry, node: Node): boolean {
  const { element, inside } = entry.options;
  const roots = [element, ...(inside?.() ?? [])];
  if (roots.some(el => el.contains(node))) return true;
  const seen = new Set<string>();
  if (roots.some(el => controls(el, node, seen))) return true;
  return realm.layers.some(other => parentOf(other) === entry && owns(other, node));
}

const inSet = (set: Set<Element> | undefined, node: Node) => {
  for (const el of set ?? []) if (el.contains(node)) return true;
  return false;
};

// Ark also counts a press within the content's box as inside, like one on an element over it.
function within(element: Element, event: MouseEvent) {
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return false;
  const { clientX: x, clientY: y } = event;
  return rect.left <= x && x <= rect.right && rect.top <= y && y <= rect.bottom;
}

function inRect(entry: Entry, event: MouseEvent) {
  const rect = entry.options.insideRect?.();
  if (!rect) return false;
  const { clientX: x, clientY: y } = event;
  return rect.left <= x && x <= rect.right && rect.top <= y && y <= rect.bottom;
}

// The element whose scrollbar a press landed on, rather than its content.
function pressedScrollbar(event: MouseEvent): Element | null {
  const target = event.target;
  if (!(target instanceof Element)) return null;
  const root = target.ownerDocument.documentElement;
  if (target === root) {
    const outside = event.clientX >= root.clientWidth || event.clientY >= root.clientHeight;
    return outside ? root : null;
  }
  if (!target.clientWidth && !target.clientHeight) return null;
  const rect = target.getBoundingClientRect();
  const style = getComputedStyle(target);
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const inBorders =
    x >= (Number.parseFloat(style.borderLeftWidth) || 0) &&
    x < rect.width - (Number.parseFloat(style.borderRightWidth) || 0) &&
    y >= (Number.parseFloat(style.borderTopWidth) || 0) &&
    y < rect.height - (Number.parseFloat(style.borderBottomWidth) || 0);
  const inPadding =
    x >= target.clientLeft &&
    x < target.clientLeft + target.clientWidth &&
    y >= target.clientTop &&
    y < target.clientTop + target.clientHeight;
  return inBorders && !inPadding ? target : null;
}

// Ark leaves a press on the scrollbar of the page, or of a box around the layer, to scrolling.
function scrolls(bar: Element, entry: Entry) {
  const { element, inside } = entry.options;
  return (
    bar === bar.ownerDocument.documentElement ||
    bar.contains(element) ||
    Boolean(inside?.().some(el => bar.contains(el)))
  );
}

function allows(entry: Entry, reason: LayerDismissReason) {
  const { dismissOnOutsidePress, dismissOnFocusOutside, modal } = entry.options;
  if (reason === 'focus-out') {
    if (modal?.()) return false;
    return dismissOnFocusOutside ? dismissOnFocusOutside() : entry.preset !== 'tooltip';
  }
  return dismissOnOutsidePress ? dismissOnOutsidePress() : entry.preset !== 'tooltip';
}

// Walks down from the top: each layer the interaction is outside of is dismissed,
// until one that contains it, whose logical descendants include everything above.
// A tooltip that ignores it is passed over, as Ark tooltips are no layers.
// A modal layer is a wall: a press stops after it, and focus-outside never reaches it or below.
// Only the layers open when the cause happened count, as Ark listens per layer
// from its mount: the click that opens a layer must not dismiss it.
function dismissOutside(
  cause: Event,
  open: readonly Entry[],
  event: Event,
  reason: LayerDismissReason,
) {
  const target = cause.target;
  if (!(target instanceof Node) || !target.isConnected) return;
  // A persistent layer (a toast region) is inside every layer.
  if (inSet(realm.persistent, target)) return;
  const focus = reason === 'focus-out';
  // Focus landing in a closing dialog is nobody's focus-outside (DS `ignoreProgrammaticFocusOutside`).
  if (focus && inSet(realm.exiting, target)) return;
  // A trap may have pulled focus back since; judge where focus is now, too.
  const active = focus ? document.activeElement : null;
  if (active && inSet(realm.persistent, active)) return;
  const pointer = cause instanceof MouseEvent;
  const bar = pointer ? pressedScrollbar(cause) : null;
  for (const entry of [...open].reverse()) {
    if (focus && entry.options.modal?.()) return;
    const allowed = allows(entry, reason);
    if (!allowed && entry.preset === 'tooltip') continue;
    if (owns(entry, target)) return;
    if (pointer && (within(entry.options.element, cause) || inRect(entry, cause))) return;
    if (active && owns(entry, active)) return;
    if (bar && scrolls(bar, entry)) return;
    if (allowed && realm.layers.includes(entry)) entry.options.onDismiss(reason, event);
    if (entry.options.modal?.()) return;
  }
}

function listen() {
  let pressing = false;
  let touch: { event: PointerEvent; open: Entry[] } | null = null;

  // Like Ark, a mouse press dismisses on the next frame after pointerdown, once
  // it has moved focus. A touch waits for its click, so a scroll never dismisses.
  const onPointerDown = (event: PointerEvent) => {
    pressing = true;
    const open = stack();
    touch = event.pointerType === 'touch' ? { event, open } : null;
    if (!touch) requestAnimationFrame(() => dismissOutside(event, open, event, 'outside-press'));
  };
  const onPointerUp = () => {
    pressing = false;
  };
  // A touch that turned into a scroll gets no click; a later keyboard click must not pick it up.
  const onPointerCancel = () => {
    pressing = false;
    touch = null;
  };
  const onClick = (event: MouseEvent) => {
    const press = touch;
    touch = null;
    if (press) dismissOutside(press.event, press.open, event, 'outside-press');
  };
  // Focus that a press moves is the press's to decide.
  const onFocusIn = (event: FocusEvent) => {
    if (pressing) return;
    const open = stack();
    requestAnimationFrame(() => dismissOutside(event, open, event, 'focus-out'));
  };
  // The top layer that takes Escape gets it. A tooltip that doesn't passes it on;
  // a popover that doesn't keeps it. The key is marked handled but not stopped.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || isComposing(event)) return;
    for (const entry of stack().reverse()) {
      const takes = entry.options.dismissOnEscape?.() ?? true;
      if (!takes && entry.preset === 'tooltip') continue;
      event.preventDefault();
      if (takes) entry.options.onDismiss('escape-key', event);
      return;
    }
  };

  const listeners = [
    ['pointerdown', onPointerDown],
    ['pointerup', onPointerUp],
    ['pointercancel', onPointerCancel],
    ['click', onClick],
    ['focusin', onFocusIn],
    ['keydown', onKeyDown],
  ] as const;
  // The document while capturing, like Ark, so a window listener can still handle a key first.
  for (const [type, listener] of listeners) {
    document.addEventListener(type, listener as EventListener, true);
  }
  return () => {
    for (const [type, listener] of listeners) {
      document.removeEventListener(type, listener as EventListener, true);
    }
  };
}

const targetsOf = (options: LayerOptions) =>
  (options.styleTargets?.() ?? []).filter((el): el is Element => el !== null);

function writeIndex(options: LayerOptions, index: number) {
  for (const el of [options.element, ...targetsOf(options)]) {
    if (el instanceof HTMLElement || el instanceof SVGElement) {
      el.style.setProperty('--layer-index', String(index));
    }
  }
}

// A removed layer keeps its last index through its exit (Zag keeps it until unmount).
function sync() {
  const order = stack();
  order.forEach((entry, index) => {
    entry.keepBelow?.(order.slice(0, index));
    writeIndex(entry.options, index);
  });
}

const depth = (entry: Entry) => {
  let n = 0;
  for (let at = parentOf(entry); at; at = parentOf(at as Entry)) n++;
  return n;
};

/** @stable */
export function pushLayer(options: LayerOptions): Layer {
  let removing = false;
  const kept: (() => void)[] = [];
  const keptBy = new Map<Entry, Set<Element>>();
  const entry: Entry = {
    preset: options.preset,
    owner: options.owner,
    options,
    index: () => stack().indexOf(entry),
    contains: node => node !== null && owns(entry, node),
    keep: el => options.keep?.(el) ?? (() => undefined),
    sync,
    // A layer above a modal stays usable while that modal makes the page inert; a target that
    // binds after the push is kept on `sync()`.
    keepBelow: below => {
      if (removing) return;
      for (const modal of below) {
        if (!modal.options.modal?.() || !modal.options.keep) continue;
        const done = keptBy.get(modal) ?? new Set();
        keptBy.set(modal, done);
        for (const el of [options.element, ...targetsOf(options)]) {
          if (!(el instanceof HTMLElement) || done.has(el)) continue;
          done.add(el);
          kept.push(modal.options.keep(el));
        }
      }
    },
    remove: () => {
      if (removing || !realm.layers.includes(entry)) return;
      removing = true;
      // Its open logical descendants close first, deepest first; unrelated layers above stay (O8).
      const below = realm.layers.filter(other => other !== entry && descends(other, entry));
      for (const other of below.sort((a, b) => depth(b) - depth(a))) {
        if (realm.layers.includes(other)) other.options.onDismiss('parent-close');
      }
      const parent = parentOf(entry);
      realm.layers.splice(realm.layers.indexOf(entry), 1);
      // A survivor (vetoed or controlled) moves up to the removed layer's parent.
      for (const other of realm.layers)
        if (parentOf(other) === entry) other.reparented = { to: parent };
      for (const release of kept.splice(0)) release();
      sync();
      if (realm.layers.length === 0) {
        realm.stop?.();
        realm.stop = null;
      }
      const el = options.element;
      realm.closed = el;
      setTimeout(() => {
        if (realm.closed === el) realm.closed = undefined;
      });
      changed();
    },
  };
  realm.layers.push(entry);
  realm.pushed = (realm.pushed ?? 0) + 1;
  realm.stop ??= listen();
  sync();
  changed();
  return entry;
}

/**
 * The open layers, oldest first, from every copy of the package.
 * @experimental
 */
export function activeLayers(): readonly Layer[] {
  return [...realm.layers];
}

/**
 * How many layers were pushed in this realm so far. Only grows.
 * @experimental
 */
export function layerCount(): number {
  return realm.pushed ?? 0;
}

/**
 * The element of the layer removed last, until the task that removed it ends.
 * @experimental
 */
export function lastClosed(): HTMLElement | undefined {
  return realm.closed;
}

/**
 * Calls `listener` on every push and remove. Returns a function that stops it.
 * @experimental
 */
export function subscribeLayers(listener: () => void): () => void {
  const listeners = (realm.listeners ??= new Set());
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The top-most registered layer that owns the node, if any.
 * @experimental
 */
export function layerOf(node: Node): Layer | undefined {
  return stack()
    .reverse()
    .find(entry => owns(entry, node));
}

/**
 * Marks a dialog content as exiting (closed, still mounted): focus landing inside it is
 * focus-outside for no layer. Returns the release.
 * @stable
 */
export function holdExiting(el: Element): () => void {
  exiting().add(el);
  return () => {
    exiting().delete(el);
  };
}

/**
 * True when the node is inside a content `holdExiting` marks.
 * @experimental
 */
export const insideExiting = (node: Node): boolean => inSet(realm.exiting, node);

/**
 * Keeps an element live over every layer, like a toast region over a modal dialog: modal layers
 * don't make it inert, whether they opened before or after, and presses or focus in it never
 * dismiss a layer (Escape still does). Returns a function that undoes it.
 * @experimental
 */
export function bindPersistentLayer(el: Element): () => void {
  persistent().add(el);
  const releases = realm.layers.flatMap(layer =>
    layer.options.keep && el instanceof HTMLElement ? [layer.options.keep(el)] : [],
  );
  let done = false;
  return () => {
    if (done) return;
    done = true;
    persistent().delete(el);
    for (const release of releases) release();
  };
}

/**
 * The persistent layers in the page, for modal side effects.
 * @experimental
 */
export function persistentLayers(): readonly Element[] {
  return [...persistent()].filter(el => el.isConnected);
}

/** @stable */
export function topLayer(): Layer | undefined {
  return stack().at(-1);
}

/**
 * State other behaviors share across package copies, like the tooltip warm delay.
 * @experimental
 */
export function layerShared(): Shared {
  return realm.shared;
}

/**
 * Whether a layer blocks what lies under it (a modal) and takes Escape, from its options, which
 * every copy's entry carries. For the shortcut registry.
 */
export function layerFlags(layer: Layer): { modal: boolean; takesEscape: boolean } {
  const { modal, dismissOnEscape } = (layer as Entry).options;
  return { modal: modal?.() ?? false, takesEscape: dismissOnEscape?.() ?? true };
}
