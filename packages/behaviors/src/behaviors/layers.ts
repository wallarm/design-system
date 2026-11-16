// Every open overlay is a layer on one stack, shared by every copy of this
// package on the page. Layers nest through a logical parent, not the DOM, so a
// popup portaled elsewhere still counts as inside the one that opened it.
// Escape, outside presses and outside focus go to the right layer, the way
// Ark's (Zag's) dismissable layers send them.

export type LayerPreset = 'popover' | 'tooltip';
export type DismissReason = 'escape' | 'outside-press' | 'focus-outside';

export interface LayerOptions {
  preset: LayerPreset;
  /** The layer's content. It gets `--layer-index`. */
  element: HTMLElement;
  /** The logical parent; none makes a top-level layer. */
  parent?: Layer | null;
  /** More nodes that count as inside, like the trigger. */
  inside?: () => readonly Element[];
  /** Default true. A popover that refuses still takes the key, like Ark's `closeOnEscape: false`. */
  dismissOnEscape?: () => boolean;
  /** Default: true for a popover, false for a tooltip. */
  dismissOnOutsidePress?: () => boolean;
  /** Default: true for a popover, false for a tooltip. */
  dismissOnFocusOutside?: () => boolean;
  onDismiss(reason: DismissReason, event: Event): void;
}

export interface Layer {
  readonly preset: LayerPreset;
  /** Depth in the stack, 0-based. */
  index(): number;
  /** Its element, its `inside()` nodes, and those of every logical descendant. */
  contains(node: Node | null): boolean;
  /** Idempotent. */
  remove(): void;
}

interface Entry extends Layer {
  readonly options: LayerOptions;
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
}) as { layers: Entry[]; shared: Shared; stop: (() => void) | null };

function owns(entry: Entry, node: Node): boolean {
  const { element, inside } = entry.options;
  if (element.contains(node) || inside?.().some(el => el.contains(node))) return true;
  return realm.layers.some(other => other.options.parent === entry && owns(other, node));
}

// Ark also counts a press within the content's box as inside, like one on an element over it.
function within(element: Element, event: MouseEvent) {
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return false;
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

const byDefault = (entry: Entry, option?: () => boolean) =>
  option ? option() : entry.preset === 'popover';

// Walks down from the top: each layer the interaction is outside of is dismissed,
// until one that contains it, whose logical descendants include everything above.
// A tooltip that ignores it is passed over, as Ark tooltips are no layers.
// Only the layers open when the cause happened count, as Ark listens per layer
// from its mount: the click that opens a layer must not dismiss it.
function dismissOutside(cause: Event, open: readonly Entry[], event: Event, reason: DismissReason) {
  const target = cause.target;
  if (!(target instanceof Node) || !target.isConnected) return;
  const pointer = cause instanceof MouseEvent;
  const bar = pointer ? pressedScrollbar(cause) : null;
  for (const entry of [...open].reverse()) {
    const { dismissOnOutsidePress, dismissOnFocusOutside } = entry.options;
    const allowed = byDefault(
      entry,
      reason === 'focus-outside' ? dismissOnFocusOutside : dismissOnOutsidePress,
    );
    if (!allowed && entry.preset === 'tooltip') continue;
    if (owns(entry, target) || (pointer && within(entry.options.element, cause))) return;
    if (bar && scrolls(bar, entry)) return;
    if (allowed && realm.layers.includes(entry)) entry.options.onDismiss(reason, event);
  }
}

function listen() {
  let pressing = false;
  let touch: { event: PointerEvent; open: Entry[] } | null = null;

  // Like Ark, a mouse press dismisses on the next frame after pointerdown, once
  // it has moved focus. A touch waits for its click, so a scroll never dismisses.
  const onPointerDown = (event: PointerEvent) => {
    pressing = true;
    const open = [...realm.layers];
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
    const open = [...realm.layers];
    requestAnimationFrame(() => dismissOutside(event, open, event, 'focus-outside'));
  };
  // The top layer that takes Escape gets it. A tooltip that doesn't passes it on;
  // a popover that doesn't keeps it. The key is marked handled but not stopped.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
    for (const entry of [...realm.layers].reverse()) {
      const takes = entry.options.dismissOnEscape?.() ?? true;
      if (!takes && entry.preset === 'tooltip') continue;
      event.preventDefault();
      if (takes) entry.options.onDismiss('escape', event);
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

function sync() {
  realm.layers.forEach((entry, index) => {
    entry.options.element.style.setProperty('--layer-index', String(index));
  });
}

export function pushLayer(options: LayerOptions): Layer {
  const entry: Entry = {
    preset: options.preset,
    options,
    index: () => realm.layers.indexOf(entry),
    contains: node => node !== null && owns(entry, node),
    remove: () => {
      const index = realm.layers.indexOf(entry);
      if (index === -1) return;
      realm.layers.splice(index, 1);
      sync();
      if (realm.layers.length === 0) {
        realm.stop?.();
        realm.stop = null;
      }
    },
  };
  realm.layers.push(entry);
  realm.stop ??= listen();
  sync();
  return entry;
}

export function topLayer(): Layer | undefined {
  return realm.layers.at(-1);
}

/** State other behaviors share across package copies, like the tooltip warm delay. */
export function layerShared(): Shared {
  return realm.shared;
}
