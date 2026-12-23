// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Only `bindPersistentLayer`, `persistentLayers` and `keep` are UI SDK's (`platform/layers.ts`),
// and from c0159a7b: Escape on a layer's content before its ancestors (`escapeLayer`, f29cbc41),
// `takesEscape` (139307b4, 26349672), each document listening for its own layers (`listenIn`),
// targets read through shadow roots (2fe3fbe2), the window blur (`onBlur`, the `iframe` case) and
// Android's back gesture (`watchClose`, ae79760a, from `popups/{popup,popup-behavior}.ts`);
// the rest is the kernel's own, after Zag's dismissable layers.
// Every open overlay is a layer on one stack, shared by every copy of this
// package on the page. Layers nest through a logical parent, not the DOM, so a
// popup portaled elsewhere still counts as inside the one that opened it.
// Escape, outside presses and outside focus go to the right layer, the way
// Ark's (Zag's) dismissable layers send them.
import { isComposing } from '../../kernel/events';
import { isRecord, prop, shared, viewOf } from '../../kernel/narrow';
import { activeElement, composedContains } from '../focus-and-keys/keepFocus';

/** @experimental */
export type LayerPreset = 'popover' | 'tooltip' | 'dialog';
/**
 * Why a layer was dismissed, in UI SDK's words (its `LayerDismissReason`, and `back` for Android's
 * back gesture); ours adds `focus-out` and `parent-close`, its logical parent closing.
 * @experimental
 */
export type LayerDismissReason =
  | 'escape-key'
  | 'outside-press'
  | 'focus-out'
  | 'parent-close'
  | 'back';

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
  /**
   * Whether Escape is this layer's right now (UI SDK). When not, the key passes to the layer below,
   * or stays the page's, like a non-modal dialog without focus. Default true.
   */
  takesEscape?: () => boolean;
  /**
   * When an outside mouse press dismisses: at `pointerdown` (default, Ark), or at `click`, once it
   * was also released outside, so a text selection dragged out of a field never does (UI SDK).
   */
  outsidePress?: 'pointerdown' | 'click';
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
  /**
   * Whether Android's back gesture dismisses it (`back`), through a CloseWatcher. Default: true for
   * the owners UI SDK gives one (a dialog, popover, menu, select, combobox and autocomplete).
   */
  closeWatcher?: boolean;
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

interface Realm {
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
  /** The documents other than the page's (an iframe's) that listen while they hold a layer. */
  frames?: Map<Document, { layers: number; stop: () => void }>;
  /** When a layer last took Escape (`performance.now()`), so a close watcher ignores that key. */
  escapeAt?: number;
}

// Its containers, which every copy's record has; the entries in them are every copy's own.
const isRealm = (value: unknown): value is Realm =>
  isRecord(value) && Array.isArray(value.layers) && isRecord(value.shared);

// The record is the protocol between package copies: change its shape only with a new key.
const realm = shared(
  'wds.layers@1',
  isRealm,
  (): Realm => ({ layers: [], shared: { openTooltip: null }, stop: null }),
);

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

// Every layer is an entry, ours or another copy's, in the stack or not (a parent that closed):
// told by its options, which the record's protocol gives every copy's entry.
const isEntry = (layer: Layer): layer is Entry => 'options' in layer && isRecord(layer.options);
const entryOf = (layer: Layer) => (isEntry(layer) ? layer : undefined);
const above = (layer: Layer) => (isEntry(layer) ? parentOf(layer) : null);

const descends = (entry: Entry, ancestor: Layer) => {
  for (let at = parentOf(entry); at; at = above(at)) if (at === ancestor) return true;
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
  if (roots.some(el => composedContains(el, node))) return true;
  const seen = new Set<string>();
  if (roots.some(el => controls(el, node, seen))) return true;
  return realm.layers.some(other => parentOf(other) === entry && owns(other, node));
}

const inSet = (set: Set<Element> | undefined, node: Node) => {
  for (const el of set ?? []) if (composedContains(el, node)) return true;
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
function pressedScrollbar(event: MouseEvent, node: Node): Element | null {
  // An iframe's nodes have their own `Element`.
  if (!(node instanceof viewOf(node).Element)) return null;
  const target = node;
  const root = target.ownerDocument.documentElement;
  if (target === root) {
    const outside = event.clientX >= root.clientWidth || event.clientY >= root.clientHeight;
    return outside ? root : null;
  }
  if (!target.clientWidth && !target.clientHeight) return null;
  const rect = target.getBoundingClientRect();
  const style = (target.ownerDocument.defaultView ?? window).getComputedStyle(target);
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
// `target` is where it happened, inside shadow roots too; `point` is a press's.
function dismissOutside(
  target: Node,
  point: MouseEvent | null,
  open: readonly Entry[],
  event: Event,
  reason: LayerDismissReason,
) {
  if (!target.isConnected) return;
  // A persistent layer (a toast region) is inside every layer.
  if (inSet(realm.persistent, target)) return;
  const focus = reason === 'focus-out';
  // Focus landing in a closing dialog is nobody's focus-outside (DS `ignoreProgrammaticFocusOutside`).
  if (focus && inSet(realm.exiting, target)) return;
  // A trap may have pulled focus back since; judge where focus is now, too.
  const active = focus ? activeElement(target.ownerDocument ?? document) : null;
  if (active && inSet(realm.persistent, active)) return;
  const bar = point ? pressedScrollbar(point, target) : null;
  for (const entry of [...open].reverse()) {
    if (focus && entry.options.modal?.()) return;
    const allowed = allows(entry, reason);
    if (!allowed && entry.preset === 'tooltip') continue;
    if (owns(entry, target)) return;
    if (point && (within(entry.options.element, point) || inRect(entry, point))) return;
    if (active && owns(entry, active)) return;
    if (bar && scrolls(bar, entry)) return;
    if (allowed && realm.layers.includes(entry)) entry.options.onDismiss(reason, event);
    if (entry.options.modal?.()) return;
  }
}

const docOf = (entry: Entry) => entry.options.element.ownerDocument;

// The top layer of `doc` that takes Escape now (UI SDK `escapeTarget`). A tooltip that refuses
// the key, or a layer that declines it (`takesEscape`), passes it on; a popover that refuses keeps it.
function escapeTarget(doc: Document) {
  for (const entry of stack().reverse()) {
    if (docOf(entry) !== doc || entry.options.takesEscape?.() === false) continue;
    if (!(entry.options.dismissOnEscape?.() ?? true) && entry.preset === 'tooltip') continue;
    return entry;
  }
  return undefined;
}

// UI SDK `escapeTop`: with `from`, only when the key goes to that layer, as its own content hears
// it before its ancestors; the document hears the rest. The key is marked handled, not stopped.
function escapeTop(doc: Document, event: KeyboardEvent, from?: Entry) {
  if (event.key !== 'Escape' || event.defaultPrevented || isComposing(event)) return;
  const target = escapeTarget(doc);
  if (!target || (from && target !== from)) return;
  event.preventDefault();
  realm.escapeAt = performance.now();
  if (target.options.dismissOnEscape?.() ?? true) target.options.onDismiss('escape-key', event);
}

// UI SDK `popupPresets`: the owners whose layer closes on Android's back.
const BACK_OWNERS = /^(dialog|popover|menu|select|combobox|autocomplete)$/;

let answering: (() => void)[] | undefined;

// Android's back gesture, through a CloseWatcher. Only on Android: on desktop
// a close watcher also takes Escape, which the layers already handle. A close
// request for an Escape the layers just handled is ignored, so one key press
// never closes two popups. `close` returns whether the layer stays open.
// Returns a cleanup, or nothing where unsupported.
function watchClose(close: (event: Event) => boolean) {
  // Not in the DOM types yet: checked by what it makes.
  const Watcher = prop(globalThis, 'CloseWatcher');
  if (typeof Watcher !== 'function') return;
  if (typeof navigator === 'undefined' || !/Android/.test(navigator.userAgent)) return;
  let destroyWatcher: (() => void) | undefined;
  let stopped = false;
  const watch = () => {
    if (stopped) return;
    let watcher: unknown;
    try {
      watcher = Reflect.construct(Watcher, []);
    } catch {
      return;
    }
    const destroy = prop(watcher, 'destroy');
    if (!(watcher instanceof EventTarget) || typeof destroy !== 'function') return;
    const made = watcher;
    destroyWatcher = () => {
      Reflect.apply(destroy, made, []);
    };
    let answered = false;
    watcher.addEventListener('cancel', event => {
      // One back gesture asks every watcher made with no user activation
      // between them, newest first, like a menu's and its submenu's opened by
      // hover. Only the topmost popup closes, and the others watch again.
      const first = !answering;
      if (first) {
        const rewatch: (() => void)[] = (answering = []);
        setTimeout(() => {
          answering = undefined;
          for (const again of rewatch.reverse()) again();
        });
      }
      if (first && performance.now() - (realm.escapeAt ?? Number.NEGATIVE_INFINITY) >= 100) {
        answered = true;
        // A popup that stays open keeps Back only while the page has a user
        // activation to spend; without one, Back leaves the page.
        if (close(event)) event.preventDefault();
      } else {
        event.preventDefault();
      }
    });
    watcher.addEventListener('close', () => {
      if (!answered) answering?.push(watch);
    });
  };
  watch();
  return () => {
    stopped = true;
    destroyWatcher?.();
  };
}

function listen(doc: Document) {
  const win = doc.defaultView ?? globalThis;
  // A node of `doc`, which an event on it always has.
  const targetOf = (event: Event) => {
    const target = event.composedPath()[0] ?? event.target;
    return target instanceof win.Node ? target : null;
  };
  let pressing = false;
  let touch: { event: PointerEvent; target: Node; open: Entry[] } | null = null;
  // A press outside a layer whose `outsidePress` is `click`, waiting for its release.
  let held: { event: PointerEvent; target: Node; open: Entry[]; top: Entry } | null = null;

  // Like Ark, a mouse press dismisses on the next frame after pointerdown, once
  // it has moved focus. A touch waits for its click, so a scroll never dismisses.
  const onPointerDown = (event: PointerEvent) => {
    pressing = true;
    held = null;
    const open = stack();
    const target = targetOf(event);
    if (!target) return;
    touch = event.pointerType === 'touch' ? { event, target, open } : null;
    if (touch) return;
    // ponytail: only the top layer the press would reach picks the timing (UI SDK's first dismissed).
    const top = [...open].reverse().find(entry => allows(entry, 'outside-press'));
    if (top?.options.outsidePress === 'click' && !owns(top, target)) {
      if (event.button === 0) held = { event, target, open, top };
      return;
    }
    requestAnimationFrame(() => dismissOutside(target, event, open, event, 'outside-press'));
  };
  const onPointerUp = (event: PointerEvent) => {
    pressing = false;
    const press = held;
    held = null;
    const target = targetOf(event);
    if (!press || !realm.layers.includes(press.top) || !target || owns(press.top, target)) return;
    dismissOutside(press.target, press.event, press.open, event, 'outside-press');
  };
  // A touch that turned into a scroll gets no click; a later keyboard click must not pick it up.
  const onPointerCancel = () => {
    pressing = false;
    touch = null;
    held = null;
  };
  const onClick = (event: MouseEvent) => {
    const press = touch;
    touch = null;
    if (press) dismissOutside(press.target, press.event, press.open, event, 'outside-press');
  };
  // Focus that a press moves is the press's to decide.
  const onFocusIn = (event: FocusEvent) => {
    if (pressing) return;
    const open = stack();
    const target = targetOf(event);
    if (target) requestAnimationFrame(() => dismissOutside(target, null, open, event, 'focus-out'));
  };
  // A layer's content hears Escape first (`escapeLayer`); here, what no content took.
  const onKeyDown = (event: KeyboardEvent) => escapeTop(doc, event);
  // A press in an iframe never reaches this document: the window blurs, and focus is on the
  // iframe. It is a press there, as Ark's listeners in same-origin frames take it.
  // Only this document's layers: one in the frame focus went into judges that press itself.
  const onBlur = (event: FocusEvent) => {
    const open = stack().filter(entry => docOf(entry) === doc);
    setTimeout(() => {
      const frame = activeElement(doc);
      if (frame?.tagName === 'IFRAME') dismissOutside(frame, null, open, event, 'outside-press');
    });
  };

  const capture = <K extends keyof DocumentEventMap>(
    type: K,
    listener: (event: DocumentEventMap[K]) => void,
  ) => {
    doc.addEventListener(type, listener, true);
    return () => doc.removeEventListener(type, listener, true);
  };
  // Presses and focus while capturing, like Ark; Escape while bubbling, after the content and its
  // children had it.
  const listeners = [
    capture('pointerdown', onPointerDown),
    capture('pointerup', onPointerUp),
    capture('pointercancel', onPointerCancel),
    capture('click', onClick),
    capture('focusin', onFocusIn),
  ];
  doc.addEventListener('keydown', onKeyDown);
  win.addEventListener('blur', onBlur);
  return () => {
    for (const stop of listeners) stop();
    doc.removeEventListener('keydown', onKeyDown);
    win.removeEventListener('blur', onBlur);
  };
}

// UI SDK `listenIn`: a layer in another document, like an iframe's, has it listen too.
function listenIn(doc: Document) {
  if (doc === document) return () => undefined;
  // In the realm, like UI SDK's `listening`: one copy listens per document, not each.
  const frames = (realm.frames ??= new Map());
  let entry = frames.get(doc);
  if (!entry) frames.set(doc, (entry = { layers: 0, stop: listen(doc) }));
  const current = entry;
  current.layers++;
  return () => {
    if (--current.layers > 0) return;
    frames.delete(doc);
    current.stop();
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
  for (let at = parentOf(entry); at; at = above(at)) n++;
  return n;
};

/** @stable */
export function pushLayer(options: LayerOptions): Layer {
  let removing = false;
  const unlisten = listenIn(options.element.ownerDocument);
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
      unlisten();
      if (unwatch) unwatch();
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
  const unwatch =
    (options.closeWatcher ?? BACK_OWNERS.test(options.owner ?? '')) &&
    watchClose(event => {
      if (realm.layers.includes(entry)) options.onDismiss('back', event);
      return realm.layers.includes(entry);
    });
  realm.layers.push(entry);
  realm.pushed = (realm.pushed ?? 0) + 1;
  realm.stop ??= listen(document);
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
  const entry = entryOf(layer);
  if (!entry) return { modal: false, takesEscape: false };
  const { modal, dismissOnEscape, takesEscape } = entry.options;
  return {
    modal: modal?.() ?? false,
    takesEscape: (takesEscape?.() ?? true) && (dismissOnEscape?.() ?? true),
  };
}

/**
 * The layer Escape pressed in `doc` goes to now: the top one that takes it.
 * @experimental
 */
export function escapeLayerOf(doc: Document = document): Layer | undefined {
  return escapeTarget(doc);
}

/**
 * Escape on the content of the layer bound to `element`, called from the content's own `keydown`
 * (UI SDK `escapeLayer`): the layer takes it before the content's ancestors, in the app and in the
 * page, hear it, once its children had the chance to take it first by preventing it. A key the
 * layer doesn't get here reaches the document, which gives it to the top layer.
 * @experimental
 */
export function escapeLayer(element: Element, event: KeyboardEvent): void {
  const own = realm.layers.find(entry => entry.options.element === element);
  if (own) escapeTop(element.ownerDocument, event, own);
}
