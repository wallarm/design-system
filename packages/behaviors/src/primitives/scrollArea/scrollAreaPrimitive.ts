// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The view binds (measure in a bind, per-bar wheel forwarding, the thumb drag on a drag session,
// the viewport and children observers, the tab stop) follow `components/scroll-area/*`; what they
// measure, write and when is Zag's (the DS oracle), written fresh from its observed behavior.
// `stickToEnd` and the `scroll-to-end` part are UI SDK c0159a7b's (`scroll-area.ts`), driven by our
// `createStickToBottom` rather than UI SDK's view follower, so a plain scroller and a ScrollArea
// follow the same way: it re-sticks within `stickThreshold`, pauses while text is selected, and
// scrolls smoothly toward the end (the DS Conversation's spring is not ported).
import { createDragSession } from '../../behaviors/drag-and-drop/drag';
import { bindTabStop } from '../../behaviors/focus-and-keys/tabbable';
import { createStickToBottom } from '../../behaviors/lists/stickToBottom';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { viewOf } from '../../kernel/narrow';
import {
  type AxisMetrics,
  draggedPosition,
  jumpPosition,
  overflows,
  scrollSides,
  thumbGeometry,
  wheelPixels,
} from './scrollAreaModel';

/** @experimental */
export type ScrollAreaOrientation = 'vertical' | 'horizontal';

/**
 * Rendered state: starts `false`/`false` and is measured before the first paint (O7).
 * @experimental
 */
export type ScrollAreaState = {
  overflowX: boolean;
  overflowY: boolean;
  /** Whether the end (the bottom) is in view, within `stickThreshold` while sticking. */
  atEnd: boolean;
  /** Whether the view follows the end as the content grows, with `stickToEnd`. */
  sticking: boolean;
};

/** @experimental */
export interface ScrollAreaOptions {
  /**
   * Whether the viewport becomes a tab stop while it overflows and holds nothing focusable (O2).
   * Kernel only; `false` for active-descendant lists (Select, DropdownMenu). Default `true`.
   */
  tabStop?: boolean;
  /**
   * Follows the end as the content grows, like a chat or a log: it starts at the end, a wheel,
   * touch or key going up lets go, and scrolling back to the end, or `scrollToEnd()`, sticks again.
   * Read when the viewport mounts. Default `false`.
   */
  stickToEnd?: boolean;
  /** How close to the end, in pixels, still counts as at the end while sticking. Default 24. */
  stickThreshold?: number;
}

/** @experimental */
export interface ScrollAreaApi {
  /** Measures now: overflow, thumbs, corner, edges (Zag `thumb.measure`). */
  measure(): void;
  /** Asks the viewport's tab stop again, after a `tabStop` change. */
  checkTabStop(): void;
  /** Scrolls to the bottom; with `stickToEnd`, it sticks to the end again. */
  scrollToEnd(options?: { behavior?: ScrollBehavior }): void;
  /** Focuses the viewport, for a part that leaves the tab order, like the end button at the end. */
  focusViewport(): void;
  bindRoot(el: HTMLElement): () => void;
  bindViewport(el: HTMLElement): () => void;
  bindContent(el: HTMLElement): () => void;
  bindScrollbar(el: HTMLElement, orientation: ScrollAreaOrientation | undefined): () => void;
  bindThumb(el: HTMLElement, orientation: ScrollAreaOrientation | undefined): () => void;
  bindCorner(el: HTMLElement): () => void;
}

type Axis = 'x' | 'y';
const axes = ['x', 'y'] as const;
const axisOf = (orientation: ScrollAreaOrientation | undefined): Axis =>
  orientation === 'horizontal' ? 'x' : 'y';

// `data-scrolling` stays this long after the last scroll (Zag `SCROLL_TIMEOUT`).
const SCROLL_TIMEOUT = 1000;
// A Firefox mouse wheel reports lines (UI SDK).
const LINE_HEIGHT = 16;

const flag = (el: Element, name: string, on: boolean) => el.toggleAttribute(name, on);
const px = (value: number) => `${value}px`;

// Observers a test DOM or an old browser lacks: a missing one observes nothing.
function observeResize(callback: () => void) {
  if (typeof ResizeObserver === 'undefined') {
    return { observe: (_el: Element) => undefined, stop: () => undefined };
  }
  const observer = new ResizeObserver(callback);
  return { observe: (el: Element) => observer.observe(el), stop: () => observer.disconnect() };
}

function createScrollView(
  store: { get(): ScrollAreaState; set(patch: Partial<ScrollAreaState>): void },
  tabStop: () => boolean,
  stick: () => { stickToEnd: boolean; threshold: number | undefined },
) {
  const log = createStickToBottom(() => ({
    threshold: stick().threshold,
    onChange: ({ following, atBottom }) => {
      const { sticking, atEnd } = store.get();
      if (sticking !== following || atEnd !== atBottom) {
        store.set({ sticking: following, atEnd: atBottom });
      }
    },
  }));
  let viewport: HTMLElement | undefined;
  let corner: HTMLElement | undefined;
  const bars = new Map<Axis, HTMLElement>();
  const thumbs = new Map<Axis, HTMLElement>();
  let hovering = false;
  let dragging = false;
  let rtl = false;
  const scrolling = { x: false, y: false };
  const timers = { x: 0, y: 0 };
  const last = { x: 0, y: 0 };
  const thumbSize = { x: 0, y: 0 };
  let checkTabStop = (): void => undefined;
  const drags = createDragSession();
  // The part holding the running drag, so it ends when that part leaves the page.
  let holder: HTMLElement | undefined;

  const host = () => viewport?.ownerDocument.defaultView ?? window;
  const readRtl = () => !!viewport && host().getComputedStyle(viewport).direction === 'rtl';
  const metricsOf = (el: HTMLElement, axis: Axis): AxisMetrics =>
    axis === 'y'
      ? { position: el.scrollTop, client: el.clientHeight, scroll: el.scrollHeight }
      : {
          position: rtl ? -el.scrollLeft : el.scrollLeft,
          client: el.clientWidth,
          scroll: el.scrollWidth,
        };
  const trackOf = (bar: HTMLElement, axis: Axis) =>
    axis === 'y' ? bar.offsetHeight : bar.offsetWidth;

  // The live attributes Zag renders on every change, written without a render.
  function paint() {
    for (const axis of axes) {
      const bar = bars.get(axis);
      const thumb = thumbs.get(axis);
      for (const el of [bar, thumb]) {
        if (!el) continue;
        flag(el, 'data-hover', hovering);
        flag(el, 'data-dragging', dragging);
      }
      if (bar) flag(bar, 'data-scrolling', scrolling[axis]);
    }
    if (corner) flag(corner, 'data-hover', hovering);
  }

  // Zag `setThumbSize`, read then write. A hidden area (no scroll size) keeps what it had.
  function measure() {
    const el = viewport;
    if (!el || el.scrollHeight === 0 || el.scrollWidth === 0) return;
    // Right to left, scrollLeft runs from 0 down to minus the maximum: a sign that disagrees asks the style.
    if (el.scrollLeft !== 0 && el.scrollLeft < 0 !== rtl) rtl = readRtl();
    const metrics = { x: metricsOf(el, 'x'), y: metricsOf(el, 'y') };
    const overflowX = overflows(metrics.x.client, metrics.x.scroll);
    const overflowY = overflows(metrics.y.client, metrics.y.scroll);
    const tracks = { x: 0, y: 0 };
    for (const axis of axes) {
      const bar = bars.get(axis);
      if (bar) tracks[axis] = trackOf(bar, axis);
    }
    const cornerSize =
      overflowX && overflowY
        ? { width: bars.get('y')?.offsetWidth ?? 0, height: bars.get('x')?.offsetHeight ?? 0 }
        : { width: 0, height: 0 };
    // Every read before the first write: a read after one lays the page out again.
    const sides = scrollSides(el, rtl);

    for (const axis of axes) {
      const bar = bars.get(axis);
      if (!bar) continue;
      const { size, offset } = thumbGeometry(metrics[axis], tracks[axis]);
      thumbSize[axis] = size;
      bar.style.setProperty(axis === 'y' ? '--thumb-height' : '--thumb-width', px(size));
      const thumb = thumbs.get(axis);
      if (thumb) {
        thumb.style.transform =
          axis === 'y'
            ? `translate3d(0,${offset}px,0)`
            : `translate3d(${rtl ? -offset : offset}px,0,0)`;
      }
    }
    if (corner) {
      corner.setAttribute('data-state', overflowX && overflowY ? 'visible' : 'hidden');
      corner.style.setProperty('--corner-width', px(cornerSize.width));
      corner.style.setProperty('--corner-height', px(cornerSize.height));
    }
    flag(el, 'data-at-top', sides.top);
    flag(el, 'data-at-bottom', sides.bottom);
    flag(el, 'data-at-left', sides.left);
    flag(el, 'data-at-right', sides.right);
    const over = { x: overflowX, y: overflowY };
    for (const axis of axes) {
      const max = Math.max(0, metrics[axis].scroll - metrics[axis].client);
      const start = over[axis] ? Math.min(Math.max(metrics[axis].position, 0), max) : 0;
      const end = over[axis] ? max - start : 0;
      el.style.setProperty(`--scroll-area-overflow-${axis}-start`, px(start));
      el.style.setProperty(`--scroll-area-overflow-${axis}-end`, px(end));
    }
    const state = store.get();
    if (state.overflowX !== overflowX || state.overflowY !== overflowY) {
      store.set({ overflowX, overflowY });
      checkTabStop();
    }
    // Without `stickToEnd`, the end button reads the edge itself.
    if (!stick().stickToEnd && state.atEnd !== sides.bottom) store.set({ atEnd: sides.bottom });
  }

  function setScrolling(axis: Axis) {
    scrolling[axis] = true;
    const view = host();
    view.clearTimeout(timers[axis]);
    timers[axis] = view.setTimeout(() => {
      scrolling[axis] = false;
      paint();
    }, SCROLL_TIMEOUT);
    paint();
  }

  function onScroll() {
    const el = viewport;
    if (!el) return;
    // Read before `measure` writes, so the read lays nothing out again.
    const now = { x: el.scrollLeft, y: el.scrollTop };
    measure();
    for (const axis of axes) {
      if (now[axis] !== last[axis]) setScrolling(axis);
    }
    last.x = now.x;
    last.y = now.y;
  }

  const setHover = (next: boolean) => {
    if (hovering === next) return;
    hovering = next;
    paint();
  };

  // Follows the pointer from `down` (no capture, every move, no Escape: Zag's `trackPointerMove`),
  // scrolling from `start` as far as the thumb travels.
  function drag(el: HTMLElement, down: PointerEvent, axis: Axis, start: number) {
    const vp = viewport;
    const bar = bars.get(axis);
    if (!vp || !bar) return;
    const doc = el.ownerDocument;
    const from = axis === 'y' ? down.clientY : down.clientX;
    const userSelect = doc.documentElement.style.userSelect;
    doc.documentElement.style.userSelect = 'none';
    const onContextMenu = () => drags.cancel();
    doc.addEventListener('contextmenu', onContextMenu);
    dragging = true;
    holder = el;
    paint();
    drags.start(el, down, {
      capture: false,
      coalesce: false,
      swallowClick: false,
      onMove: sample => {
        const delta = (axis === 'y' ? sample.y : sample.x) - from;
        // Raw scrollLeft and raw delta: right to left the signs agree (Zag).
        const next = draggedPosition(
          start,
          delta,
          metricsOf(vp, axis),
          trackOf(bar, axis),
          thumbSize[axis],
        );
        if (axis === 'y') vp.scrollTop = next;
        else vp.scrollLeft = next;
        setScrolling(axis);
      },
      onEnd: () => {
        doc.documentElement.style.userSelect = userSelect;
        doc.removeEventListener('contextmenu', onContextMenu);
        dragging = false;
        holder = undefined;
        paint();
      },
    });
  }

  const endPress = (el: HTMLElement) => {
    if (holder === el) drags.cancel();
  };

  return {
    measure,
    checkTabStop: () => checkTabStop(),
    scrollToEnd({ behavior = 'smooth' } = {}) {
      if (stick().stickToEnd) log.scrollToBottom({ behavior });
      else viewport?.scrollTo({ top: viewport.scrollHeight, behavior });
    },
    focusViewport: () => viewport?.focus({ preventScroll: true }),
    bindRoot(el: HTMLElement) {
      // The pointer may already be over it when it mounts (Zag `checkHovering`).
      if (viewport?.matches(':hover')) setHover(true);
      // Any pointer type counts, touch too (Zag); a move keeps it on after a leave to a child.
      const enter = () => setHover(true);
      const move = (event: PointerEvent) => {
        const { target } = event;
        if (target instanceof viewOf(el).Node && el.contains(target)) setHover(true);
      };
      const leave = (event: PointerEvent) => {
        const to = event.relatedTarget;
        if (!(to instanceof viewOf(el).Node && el.contains(to))) setHover(false);
      };
      el.addEventListener('pointerenter', enter);
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      const resize = observeResize(measure);
      resize.observe(el);
      return () => {
        el.removeEventListener('pointerenter', enter);
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
        resize.stop();
        drags.cancel();
      };
    },
    bindViewport(el: HTMLElement) {
      viewport = el;
      rtl = readRtl();
      last.x = el.scrollLeft;
      last.y = el.scrollTop;
      const stop = bindTabStop(
        el,
        () => tabStop() && (store.get().overflowX || store.get().overflowY),
        // A viewport that doesn't scroll leaves the tab order (4a222ce7); `tabStop` false keeps
        // its viewport untouched (active-descendant lists, DS parity).
        { skipWhenUnwanted: tabStop },
      );
      checkTabStop = stop.check;
      measure();
      // ponytail: `stickToEnd` is read at mount; a later change needs a remount (a `key`).
      const unstick = stick().stickToEnd ? log.connect(el) : undefined;
      el.addEventListener('scroll', onScroll);
      const resize = observeResize(measure);
      resize.observe(el);
      // A mount while hidden measures nothing; the first time it shows, it measures (Zag).
      let visible: IntersectionObserver | undefined;
      if (typeof IntersectionObserver !== 'undefined') {
        visible = new IntersectionObserver(entries => {
          if (!entries.some(entry => entry.intersectionRatio > 0)) return;
          visible?.disconnect();
          measure();
        });
        visible.observe(el);
      }
      return () => {
        unstick?.();
        el.removeEventListener('scroll', onScroll);
        resize.stop();
        visible?.disconnect();
        stop.stop();
        const view = host();
        for (const axis of axes) {
          view.clearTimeout(timers[axis]);
          scrolling[axis] = false;
        }
        if (viewport === el) {
          viewport = undefined;
          checkTabStop = () => undefined;
        }
      };
    },
    // Content growing inside an `h-full` content resizes its children, not it (O4).
    bindContent(el: HTMLElement) {
      const resize = observeResize(measure);
      const observeChildren = () => {
        resize.observe(el);
        for (const child of Array.from(el.children)) resize.observe(child);
      };
      observeChildren();
      const children =
        typeof MutationObserver === 'undefined'
          ? undefined
          : new MutationObserver(() => {
              observeChildren();
              measure();
            });
      children?.observe(el, { childList: true });
      measure();
      return () => {
        resize.stop();
        children?.disconnect();
      };
    },
    bindScrollbar(el: HTMLElement, orientation: ScrollAreaOrientation | undefined) {
      const axis = axisOf(orientation);
      bars.set(axis, el);
      paint();
      measure();
      // Bound per bar, so a bar mounted later forwards too (O5).
      const onWheel = (event: WheelEvent) => {
        const vp = viewport;
        if (!vp || event.ctrlKey) return;
        const y = axis === 'y';
        if (!y) rtl = readRtl();
        const metrics = metricsOf(vp, axis);
        const delta = wheelPixels(
          y ? event.deltaY : event.deltaX,
          event.deltaMode,
          LINE_HEIGHT,
          metrics.client,
        );
        if (delta === 0 || !overflows(metrics.client, metrics.scroll)) return;
        const position = y ? vp.scrollTop : vp.scrollLeft;
        const max = metrics.scroll - metrics.client;
        const low = !y && rtl ? -max : 0;
        const high = !y && rtl ? 0 : max;
        // At that edge, the page scrolls.
        if ((position <= low && delta < 0) || (position >= high && delta > 0)) return;
        event.preventDefault();
        if (y) vp.scrollTop += delta;
        else vp.scrollLeft += delta;
      };
      // A press on the track itself (not the thumb) jumps there, then drags (Zag, no paging).
      const onPointerDown = (event: PointerEvent) => {
        const vp = viewport;
        if (!vp || event.target !== el || !drags.accepts(event)) return;
        event.stopPropagation();
        if (axis === 'x') rtl = readRtl();
        const rect = el.getBoundingClientRect();
        const point =
          axis === 'y'
            ? event.clientY - rect.top
            : rtl
              ? rect.right - event.clientX
              : event.clientX - rect.left;
        const position = jumpPosition(
          point,
          metricsOf(vp, axis),
          trackOf(el, axis),
          thumbSize[axis],
        );
        if (axis === 'y') vp.scrollTop = position;
        else vp.scrollLeft = rtl ? -position : position;
        drag(el, event, axis, axis === 'y' ? vp.scrollTop : vp.scrollLeft);
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      el.addEventListener('pointerdown', onPointerDown);
      return () => {
        el.removeEventListener('wheel', onWheel);
        el.removeEventListener('pointerdown', onPointerDown);
        endPress(el);
        if (bars.get(axis) === el) bars.delete(axis);
        el.style.removeProperty(axis === 'y' ? '--thumb-height' : '--thumb-width');
      };
    },
    bindThumb(el: HTMLElement, orientation: ScrollAreaOrientation | undefined) {
      const axis = axisOf(orientation);
      thumbs.set(axis, el);
      paint();
      measure();
      const onPointerDown = (event: PointerEvent) => {
        const vp = viewport;
        if (!vp || !drags.accepts(event)) return;
        if (axis === 'x') rtl = readRtl();
        drag(el, event, axis, axis === 'y' ? vp.scrollTop : vp.scrollLeft);
      };
      el.addEventListener('pointerdown', onPointerDown);
      return () => {
        el.removeEventListener('pointerdown', onPointerDown);
        endPress(el);
        if (thumbs.get(axis) === el) thumbs.delete(axis);
      };
    },
    bindCorner(el: HTMLElement) {
      corner = el;
      paint();
      measure();
      return () => {
        if (corner === el) corner = undefined;
      };
    },
  } satisfies ScrollAreaApi;
}

const overflowAttrs = ({ overflowX, overflowY }: ScrollAreaState) => ({
  'data-overflow-x': overflowX ? '' : undefined,
  'data-overflow-y': overflowY ? '' : undefined,
});
// The end button hides at the end, and as soon as the view heads there (UI SDK `endButtonShown`).
const endButtonShown = (state: ScrollAreaState) => !state.atEnd && !state.sticking;

type OrientationProps = { orientation?: ScrollAreaOrientation };
const orientationProps = slotProps<OrientationProps>({ orientation: true });

/**
 * A native scroller with custom scrollbars (Zag's model, R156): `{ overflowX, overflowY }` is the
 * only rendered state; hover, edges, scrolling, dragging, thumb and corner geometry are written in
 * `bind` without a render, on the viewport, scrollbars, thumbs and corner (never the root). No
 * `dir`: right to left follows the page. No inline layout: the styled parts place the bars.
 * @experimental
 */
export const scrollArea = definePrimitive({
  name: 'scroll-area',
  state: (options: ScrollAreaOptions): ScrollAreaState => ({
    overflowX: false,
    overflowY: false,
    atEnd: true,
    sticking: !!options.stickToEnd,
  }),
  controlled: [],
  options: { tabStop: 'boolean', stickToEnd: 'boolean', stickThreshold: 'number' },
  api: (ctx): ScrollAreaApi => {
    const view = createScrollView(
      ctx.store,
      () => ctx.options().tabStop ?? true,
      () => ({
        stickToEnd: !!ctx.options().stickToEnd,
        threshold: ctx.options().stickThreshold,
      }),
    );
    // A `tabStop` change asks the viewport's tab stop again.
    ctx.onConnect(() => ctx.onOptions(view.checkTabStop));
    return view;
  },
  agent: {},
  slots: {
    root: {
      role: 'presentation',
      attrs: state => ({
        ...overflowAttrs(state),
        'data-sticking': state.sticking ? '' : undefined,
      }),
      bind: (el, { api }) => api.bindRoot(el),
    },
    viewport: {
      role: 'presentation',
      // As Zag's inline style: the native scrollbar hides, the drawn one stands in. Inline, so a
      // page-wide `* { scrollbar-width: thin }` outside any cascade layer (the DS theme's) can't
      // bring it back over a utility class. Old WebKit also needs `::-webkit-scrollbar` hidden.
      attrs: state => ({ ...overflowAttrs(state), style: { scrollbarWidth: 'none' } }),
      bind: (el, { api }) => api.bindViewport(el),
    },
    content: {
      role: 'presentation',
      attrs: overflowAttrs,
      bind: (el, { api }) => api.bindContent(el),
    },
    scrollbar: {
      props: orientationProps,
      attrs: (state, { props }) => ({
        'data-orientation': props.orientation ?? 'vertical',
        ...overflowAttrs(state),
      }),
      bind: (el, { api, props }) => api.bindScrollbar(el, props.orientation),
    },
    thumb: {
      props: orientationProps,
      attrs: (_state, { props }) => ({ 'data-orientation': props.orientation ?? 'vertical' }),
      bind: (el, { api, props }) => api.bindThumb(el, props.orientation),
    },
    corner: {
      attrs: overflowAttrs,
      bind: (el, { api }) => api.bindCorner(el),
    },
    // A button that scrolls to the end, like "Jump to latest" in a chat. While it shouldn't
    // show, it's inert, so it can fade out without taking focus (UI SDK).
    'scroll-to-end': {
      attrs: state => ({
        type: 'button',
        'data-visible': endButtonShown(state) ? '' : undefined,
        inert: endButtonShown(state) ? undefined : true,
      }),
      press: ({ api, el }, event) => {
        // The button goes inert at the end, which would drop focus on the page.
        if (el.ownerDocument.activeElement === el) api.focusViewport();
        api.scrollToEnd();
        event?.preventDefault();
      },
    },
  },
});
