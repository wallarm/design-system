// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The sheet a drawer's content becomes: it rests on snap points, follows a pointer dragged along its
// axis, and settles or dismisses on release. From `popups/sheet.ts`, `popups/sheet-axis.ts` and the
// release of `popups/sheet-pointer.ts`. Ours: one pointer driver on `bindDrag`, settling with Web
// Animations on one curve instead of UI SDK's fitted spring, a fade under reduced motion, and the
// backdrop's opacity following the sheet; no scroll-snap driver, keyboard inset, outlets, theme
// color, edge-swipe guard or stacked push-back.
// ponytail: one ease curve, not the iOS spring; port `motion/machine.ts` when the feel matters.
import { bindDrag, isDragPress } from '../../behaviors/drag';
import {
  chooseSnapTarget,
  findSnapIndex,
  type ResolvedSnapPoint,
  resolveSnapPoints,
  rubberBand,
  type SnapPoint,
} from './snapPoints';

/**
 * The edge a drawer comes from. `start` and `end` follow the writing direction.
 * @experimental
 */
export type DrawerSide = 'top' | 'bottom' | 'left' | 'right' | 'start' | 'end';

/**
 * A side on screen, after `start` and `end` are resolved.
 * @experimental
 */
export type PhysicalSide = 'top' | 'bottom' | 'left' | 'right';

/** `start` and `end` on screen. */
export function physicalSide(side: DrawerSide, rtl: boolean): PhysicalSide {
  if (side === 'start') return rtl ? 'right' : 'left';
  if (side === 'end') return rtl ? 'left' : 'right';
  return side;
}

export const isVertical = (side: PhysicalSide) => side === 'bottom' || side === 'top';

/** +1 when the edge is at the end of its axis (bottom, right), else −1. */
export const towardEdge = (side: PhysicalSide) => (side === 'bottom' || side === 'right' ? 1 : -1);

/** The `translate` that moves a sheet `offset` px toward its edge from where it's laid out. */
const translateValue = (side: PhysicalSide, offset: number) => {
  const value = `${Math.round(offset * towardEdge(side) * 100) / 100}px`;
  return isVertical(side) ? `0 ${value}` : `${value} 0`;
};

/**
 * The full-screen element the sheet sits in (`styleHost` upstream): a flex box that puts the sheet
 * against its edge and lets presses beside it through.
 */
export function hostStyle(side: PhysicalSide, rtl: boolean): Record<string, string> {
  // A row runs right to left in RTL, so the right edge is its start there.
  const atEnd = isVertical(side) ? side === 'bottom' : (side === 'right') !== rtl;
  return {
    position: 'fixed',
    inset: '0',
    display: 'flex',
    flexDirection: isVertical(side) ? 'column' : 'row',
    justifyContent: atEnd ? 'flex-end' : 'flex-start',
    pointerEvents: 'none',
  };
}

// Controls keep their own presses; a drag never starts on one but the handle.
const controls =
  'a[href], button, input, textarea, select, label, summary, [contenteditable], [role="button"], [role="link"], [role="slider"], [role="separator"], [tabindex]:not([tabindex="-1"])';

// The nearest element between the target and the sheet that scrolls along the axis (sheet-axis.ts).
function scrollAreaAt(target: Element, sheet: HTMLElement, side: PhysicalSide) {
  const view = sheet.ownerDocument.defaultView;
  if (!view) return null;
  const vertical = isVertical(side);
  for (let node: Element | null = target; node && node !== sheet.parentElement; ) {
    const scrollable = vertical
      ? node.scrollHeight > node.clientHeight + 1
      : node.scrollWidth > node.clientWidth + 1;
    const style = view.getComputedStyle(node);
    if (scrollable && /auto|scroll/.test(vertical ? style.overflowY : style.overflowX)) {
      return node as HTMLElement;
    }
    node = node.parentElement;
  }
  return null;
}

// Whether the area is scrolled away from where a drag toward the edge would close the sheet.
function scrolledAway(area: HTMLElement, side: PhysicalSide) {
  if (side === 'bottom') return area.scrollTop > 0.5;
  if (side === 'top') return area.scrollHeight - area.clientHeight - area.scrollTop > 0.5;
  const left = Math.abs(area.scrollLeft);
  const max = area.scrollWidth - area.clientWidth;
  const rtl = getComputedStyle(area).direction === 'rtl';
  const fromLeft = rtl ? max - left : left;
  return (side === 'right' ? fromLeft : max - fromLeft) > 0.5;
}

/** What a sheet reads from its drawer, when it matters, so option changes apply while open. */
export interface SheetOptions {
  side(): PhysicalSide;
  snapPoints(): readonly SnapPoint[];
  /** The snap point it rests on, from the drawer's state. */
  snapPoint(): SnapPoint | null;
  /** Whether a swipe can close it: when false, a drag past the smallest snap point resists. */
  dismissible(): boolean;
  backdrop(): HTMLElement | null;
  /** A release chose another snap point. */
  onSnap(point: SnapPoint, event: PointerEvent): void;
  /** A release chose closed. */
  onDismiss(event: PointerEvent): void;
  onDrag(dragging: boolean): void;
  /** The snap points were measured again: ascending. */
  onLayout(resolved: readonly ResolvedSnapPoint[]): void;
}

/** A sheet attached to a drawer's content. */
export interface Sheet {
  /** Shows it at its snap point, rising from closed unless `animate` is false. */
  open(animate: boolean): void;
  /** Settles closed; presence waits for the animation. */
  close(): void;
  snapTo(point: SnapPoint | null): void;
  /** The resolved snap points, ascending. */
  resolved(): readonly ResolvedSnapPoint[];
  destroy(): void;
}

// After the vaul and iOS sheet curve; the same for opening, settling and closing.
const timing = { duration: 400, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' };
const fade = { duration: 200, easing: 'ease' };
// How far back, in ms, the release velocity looks (UI SDK's `velocityHorizon`).
const horizon = 70;

/** Makes `el`, a drawer's content, a sheet. Returns its controls; `destroy` undoes every style. */
export function attachSheet(el: HTMLElement, options: SheetOptions): Sheet {
  const doc = el.ownerDocument;
  const view = doc.defaultView ?? window;
  const reduced = () => !!view.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let resolved: ResolvedSnapPoint[] = [];
  let size = 0;
  // The extent shown, in px from the edge, as last written.
  let extent = 0;
  let animations: Animation[] = [];
  let dragging = false;
  let destroyed = false;

  function measure() {
    const side = options.side();
    const host = el.parentElement;
    const container = isVertical(side)
      ? (host?.clientHeight ?? view.innerHeight)
      : (host?.clientWidth ?? view.innerWidth);
    size = isVertical(side) ? el.offsetHeight : el.offsetWidth;
    const rootFontSize = parseFloat(view.getComputedStyle(doc.documentElement).fontSize) || 16;
    const next = resolveSnapPoints(options.snapPoints(), {
      container,
      content: size,
      rootFontSize,
    });
    if (!next.length)
      next.push({ id: 'content', value: 'content', extent: size, ids: ['content'] });
    const changed =
      next.length !== resolved.length ||
      next.some(
        (point, index) =>
          point.id !== resolved[index]?.id ||
          Math.abs(point.extent - (resolved[index]?.extent ?? 0)) >= 0.5,
      );
    resolved = next;
    if (changed) options.onLayout(resolved);
    return changed;
  }

  const extentOf = (point: SnapPoint | null) =>
    resolved[findSnapIndex(resolved, point)]?.extent ?? resolved[0]?.extent ?? size;
  // The backdrop's opacity: full from the smallest snap point up.
  const dim = (at: number) => Math.min(1, Math.max(0, at / (resolved[0]?.extent || size || 1)));

  function write(next: number) {
    extent = next;
    // At rest it leaves `translate` to the page's CSS, like a parent's push-back.
    if (Math.abs(size - next) < 0.005) el.style.removeProperty('translate');
    else el.style.translate = translateValue(options.side(), size - next);
    const backdrop = options.backdrop();
    if (backdrop) backdrop.style.opacity = String(dim(next));
  }

  // Where the sheet is drawn now, mid-animation included.
  function drawnExtent() {
    if (!animations.length) return extent;
    const value = view.getComputedStyle(el).translate;
    if (!value || value === 'none') return extent;
    const [x = 0, y = x] = value.split(' ').map(parseFloat);
    const side = options.side();
    return size - (isVertical(side) ? y : x) * towardEdge(side);
  }

  function stop() {
    for (const animation of animations) animation.cancel();
    animations = [];
  }

  function play(list: (Animation | undefined)[]) {
    const running = list.filter((animation): animation is Animation => !!animation);
    animations = running;
    Promise.all(running.map(animation => animation.finished)).then(
      () => {
        if (animations === running) animations = [];
      },
      () => {
        // Canceled: the next move took over.
      },
    );
  }

  function animateTo(to: number, { closing = false } = {}) {
    const from = drawnExtent();
    stop();
    const side = options.side();
    const backdrop = options.backdrop();
    const still = closing && reduced();
    // Under reduced motion it closes where it is, fading out; the next open starts from closed.
    if (still) {
      extent = 0;
      if (backdrop) backdrop.style.opacity = '0';
    } else write(to);
    if (typeof el.animate !== 'function' || destroyed) return;
    if (reduced()) {
      // Fading instead of sliding: only an open or a close moves anything.
      if (from === 0 || closing) {
        const opacity = closing ? [1, 0] : [0, 1];
        play([
          el.animate({ opacity }, { ...fade, fill: closing ? 'forwards' : 'none' }),
          backdrop?.animate({ opacity: [dim(from), dim(to)] }, fade),
        ]);
      }
      return;
    }
    if (Math.abs(from - to) < 0.5) return;
    play([
      el.animate(
        { translate: [translateValue(side, size - from), translateValue(side, size - to)] },
        timing,
      ),
      backdrop?.animate({ opacity: [dim(from), dim(to)] }, timing),
    ]);
  }

  // A release, refused or left unconfirmed by a controlled owner, springs back once a frame passed.
  function settleBack() {
    requestAnimationFrame(() => {
      if (!destroyed && !dragging && !animations.length) animateTo(extentOf(options.snapPoint()));
    });
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 || dragging || !(event.target instanceof Element)) return;
    // A drag inside, like a sortable item's, keeps its press (UI SDK's sheet-pointer).
    if (isDragPress(event)) return;
    const target = event.target;
    if (target.closest('[data-drawer-no-drag]')) return;
    const control = target.closest(controls);
    if (
      control &&
      el.contains(control) &&
      control !== el &&
      !control.closest('[data-drawer-handle]')
    )
      return;
    const side = options.side();
    const area = scrollAreaAt(target, el, side);
    if (area && scrolledAway(area, side)) return;
    const vertical = isVertical(side);
    const sign = towardEdge(side);
    // The pointer along the axis, growing toward the edge.
    const along = (e: PointerEvent) => (vertical ? e.clientY : e.clientX) * sign;
    const origin = along(event);
    let start = extent;
    let samples: { t: number; e: number }[] = [];
    // Where the pointer would put it without the rubber band: a refused swipe still asks.
    let raw = extent;
    bindDrag(el, event, {
      threshold: event.pointerType === 'mouse' ? 4 : 8,
      onStart: moved => {
        const dx = Math.abs(moved.clientX - event.clientX);
        const dy = Math.abs(moved.clientY - event.clientY);
        // Across the axis, or growing an area that scrolls: not the sheet's drag.
        if (vertical ? dx > dy : dy > dx) return false;
        const largest = resolved[resolved.length - 1]?.extent ?? size;
        if (area && along(moved) < origin && extent >= largest - 0.5) return false;
        start = drawnExtent();
        stop();
        dragging = true;
        options.onDrag(true);
      },
      onMove: ({ event: moved }) => {
        if (!dragging) return;
        const smallest = resolved[0]?.extent ?? size;
        const largest = resolved[resolved.length - 1]?.extent ?? size;
        let next = start - (along(moved) - origin);
        raw = next;
        if (next > largest) next = largest + rubberBand(next - largest);
        else if (next < smallest && !options.dismissible()) {
          next = smallest - rubberBand(smallest - next);
        }
        write(Math.max(0, next));
        samples.push({ t: moved.timeStamp, e: extent });
        samples = samples.filter(sample => moved.timeStamp - sample.t <= horizon);
      },
      onEnd: (ended, canceled) => {
        if (!dragging) return;
        dragging = false;
        options.onDrag(false);
        const first = samples[0];
        const last = samples[samples.length - 1];
        const velocity =
          first && last && last.t > first.t ? (last.e - first.e) / (last.t - first.t) : 0;
        const candidates = [0, ...resolved.map(point => point.extent)];
        const index = canceled
          ? -1
          : chooseSnapTarget({ extent: Math.min(raw, extent), velocity, candidates });
        const point = resolved[index - 1];
        if (index === 0) options.onDismiss(ended);
        else if (point && findSnapIndex(resolved, options.snapPoint()) !== index - 1) {
          options.onSnap(point.value, ended);
        } else {
          animateTo(extentOf(options.snapPoint()));
          return;
        }
        settleBack();
      },
    });
  }

  el.addEventListener('pointerdown', onPointerDown);
  el.style.willChange = 'translate';
  // The content changed size, like a resize handle's drag, or the screen did.
  const observer =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          if (measure() && !dragging && !animations.length) write(extentOf(options.snapPoint()));
        })
      : null;
  observer?.observe(el);
  if (el.parentElement) observer?.observe(el.parentElement);

  return {
    open(animate) {
      measure();
      if (animate) {
        stop();
        write(0);
        animateTo(extentOf(options.snapPoint()));
      } else write(extentOf(options.snapPoint()));
    },
    close: () => animateTo(0, { closing: true }),
    snapTo(point) {
      if (!dragging) animateTo(extentOf(point));
    },
    resolved: () => resolved,
    destroy() {
      destroyed = true;
      stop();
      observer?.disconnect();
      el.removeEventListener('pointerdown', onPointerDown);
      el.style.removeProperty('translate');
      el.style.removeProperty('will-change');
    },
  };
}
