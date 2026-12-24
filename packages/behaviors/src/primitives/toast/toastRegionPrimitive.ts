// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// `naturalHeight`, the ResizeObserver measure and the attention listeners (pointer without touch,
// focus in and out, a hidden page) follow `components/toast/{toast-dom,toast-api}.ts`. The stack
// geometry, the data attributes, the ghost elements, the Alt+T hotkey, the focus restore and the
// one-frame mouse ignore are Zag's (the DS oracle), written fresh from its observed behavior.
// The `action` and `progress` slots follow c0159a7b `toast-parts.ts` (82f88262 for progress):
// `buttonAttrs`, `holdsProgress` and `placeProgress`. Ours: the pending marks go on the pressed
// element (two Actions share the slot's attributes, as the dialog's Close parts do), the error goes
// to `onActionError`, and there is no toaster-level action (the DS `actions` is ReactNode).

import type { ActionDetails } from '../../behaviors/core/action';
import { actionErrors, announcePending, runAction } from '../../behaviors/core/action';
import { insideActiveTrap } from '../../behaviors/focus-and-keys/focusTrap';
import { bindPersistentLayer } from '../../behaviors/popups-and-layers/layers';
import { overlays } from '../../behaviors/popups-and-layers/overlays';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { sourceOf, trackInput } from '../../kernel/modality';
import { changeSource } from '../../kernel/source';
import type { Store } from '../../kernel/types';
import type { ToastRecord, ToastStore } from './toaster';
import { REMOVE_DELAY } from './toaster';
import { createToastTimers, type ToastPauseReason, toastPersists } from './toastTimers';

/** @experimental */
export interface ToastRegionOptions {
  /** The toasts to show: a `createToastStore()` store (`sharedToastStore()` is the shared one). */
  store: ToastStore;
  /** The region's name. Default `'Notifications'`. */
  label?: string;
  /** Pixels between expanded toasts. Default 12. */
  gap?: number;
  /** Open toasts shown at once; later ones wait hidden in the stack, timers stopped. Default 3. */
  max?: number;
  /** Runs when a `ToastAction`'s `onAction` throws or its Promise rejects; its toast stays open. */
  onActionError?: (error: unknown, id: string) => void;
  /** What a pending `ToastAction` says after a second. Default `'Loading'`. */
  pendingAnnouncement?: string;
  /**
   * Whether the pointer resting on the region pauses its timers. It expands the stack either way,
   * and keyboard focus in the region always pauses. Default true.
   */
  pauseOnHover?: boolean;
  /**
   * Whether the window losing focus, like to another app, pauses the timers. A hidden page always
   * does. Default false (UI SDK defaults to true; DS never paused on it).
   */
  pauseOnWindowBlur?: boolean;
}

/**
 * The `action` slot's props: the toast id (`value`, from the enclosing toast in React), what a
 * press runs, and whether it then dismisses the toast.
 * @experimental
 */
export interface ToastActionProps {
  value?: string;
  /**
   * Runs on a press. A returned Promise makes the part pending (`data-pending`, `aria-busy`,
   * `aria-disabled`) and holds its toast's timer until it settles. Throws and rejections keep the
   * toast open and go to `onActionError`.
   */
  onAction?: (event: Event | undefined, details: ActionDetails) => unknown;
  /** Dismiss the toast once the action succeeds. Default true. */
  dismiss?: boolean;
}

/** @experimental */
export type ToastRegionState = {
  expanded: boolean;
  paused: boolean;
  /**
   * The store's toasts, newest first: render one `toast` part per entry. One behind `max` open
   * toasts renders hidden (`visibility: hidden`) at its stack place.
   */
  toasts: readonly ToastRecord[];
  /** Toast ids whose timer a pending `ToastAction` holds. */
  held: readonly string[];
  /** Toast ids whose title / description part is bound (O1: no dangling references). */
  titled: readonly string[];
  described: readonly string[];
};

/** @experimental */
export interface ToastRegionApi {
  /** Dismisses one toast through the store. */
  dismiss(id: string): void;
  /** Open toasts shown at once (`max`). */
  max(): number;
  /**
   * The time a toast has left, in ms, for a progress bar: the full duration until it starts and
   * while it persists, frozen while paused, back to full when its timer restarts. 0 without one.
   */
  remaining(id: string): number;
  bindRegion(el: HTMLElement): () => void;
  bindToast(el: HTMLElement, id: string): () => void;
  /** Runs a `ToastAction` press on `el` for toast `id`. */
  pressAction(el: HTMLElement, id: string, props: ToastActionProps, event?: Event): void;
  /** Puts a progress bar where its toast's timer is, and again on each timer restart. */
  bindProgress(el: HTMLElement, id: string): () => void;
  /** Pauses every timer in the region for a reason, until `resume(reason)`. Other reasons keep their own hold. */
  pause(reason: ToastPauseReason): void;
  /** Clears one pause reason. Timers run again once no reason is left. */
  resume(reason: ToastPauseReason): void;
}

const MAX_Z_INDEX = '2147483647';
// The toast variables, so a key a state no longer writes is removed (React drops them the same way).
const TOAST_KEYS = [
  'position',
  'pointer-events',
  'visibility',
  'bottom',
  '--opacity',
  '--remove-delay',
  '--duration',
  '--initial-height',
  '--offset',
  '--index',
  '--z-index',
  '--lift-amount',
  '--y',
  '--x',
  '--sign',
  '--lift',
  '--height',
  '--base-scale',
  '--scale',
];

/** Cancels the CSS transitions running on `el`: it shows its current style at once. */
function dropTransitions(el: HTMLElement) {
  if (typeof CSSTransition === 'undefined') return;
  for (const animation of el.getAnimations()) {
    if (animation instanceof CSSTransition) animation.cancel();
  }
}

/** The height a toast would have with `height: auto` (UI SDK `naturalHeight`); NaN without layout. */
function naturalHeight(el: HTMLElement) {
  const { style } = el;
  const value = style.getPropertyValue('height');
  const priority = style.getPropertyPriority('height');
  style.setProperty('height', 'auto', 'important');
  const css = getComputedStyle(el);
  let height = Number.parseFloat(css.height);
  if (css.boxSizing !== 'border-box') {
    for (const side of ['Top', 'Bottom'] as const) {
      height +=
        (Number.parseFloat(css[`padding${side}`]) || 0) +
        (Number.parseFloat(css[`border${side}Width`]) || 0);
    }
  }
  style.setProperty('height', value, priority);
  // Read again with its height back, so the next change transitions from it rather than from auto.
  // oxlint-disable-next-line no-unused-expressions -- the read forces a style recalc, which is the point
  getComputedStyle(el).height;
  return height;
}

/**
 * A height as a pixel value (UI SDK `writeHeight`, 7d936093). A toast with no layout, like one
 * under a hidden ancestor, has no height to measure, so its variables stay unset (`undefined`) and
 * the page's own styles apply until it's laid out.
 */
function pixels(height: number): string | undefined {
  return Number.isNaN(height) ? undefined : `${height}px`;
}

interface Geometry {
  index: number;
  count: number;
  offset: number;
  height: number;
  mounted: boolean;
  stacked: boolean;
  visible: boolean;
  duration: number;
}

/** Zag `getPlacementStyle`, bottom placement. */
function toastStyle(g: Geometry): Record<string, string | undefined> {
  const frontmost = g.index === 0;
  const style: Record<string, string | undefined> = {
    position: 'absolute',
    'pointer-events': 'auto',
    bottom: '0',
    '--opacity': '0',
    '--remove-delay': `${REMOVE_DELAY}ms`,
    '--duration': `${g.duration}ms`,
    '--initial-height': pixels(g.height),
    '--offset': pixels(g.offset),
    '--index': String(g.index),
    '--z-index': String(g.count - g.index),
    '--lift-amount': 'calc(var(--lift) * var(--gap))',
    '--x': '0',
    '--sign': '1',
    '--y': '100%',
    '--lift': '-1',
  };
  if (g.mounted) {
    Object.assign(style, { '--y': '0', '--opacity': '1' });
    if (g.stacked) {
      Object.assign(style, {
        '--y': 'calc(var(--lift) * var(--offset))',
        '--height': 'var(--initial-height)',
      });
    }
  }
  if (!g.visible) Object.assign(style, { '--opacity': '0', 'pointer-events': 'none' });
  if (!frontmost && !g.stacked) {
    Object.assign(style, {
      '--base-scale': 'var(--index) * 0.05 + 1',
      '--y': 'calc(var(--lift-amount) * var(--index))',
      '--scale': 'calc(-1 * var(--base-scale))',
      '--height': 'var(--first-height)',
    });
    if (!g.visible) style['--y'] = 'calc(var(--sign) * 40%)';
  }
  if (!frontmost && g.stacked && !g.visible) {
    style['--y'] = 'calc(var(--lift) * var(--offset) + var(--lift) * -100%)';
  }
  if (frontmost && !g.visible) style['--y'] = 'calc(var(--lift) * -100%)';
  return style;
}

function write(
  el: HTMLElement,
  style: Record<string, string | undefined>,
  keys: readonly string[],
) {
  // Removals first: removing a longhand (`left`) after its shorthand (`inset`) was set would
  // erase that side of the shorthand.
  for (const key of keys) if (style[key] === undefined) el.style.removeProperty(key);
  for (const key of keys) {
    const value = style[key];
    if (value !== undefined) el.style.setProperty(key, value);
  }
}

/** Zag's two ghosts: `before` keeps pointer events on a closing toast, `after` bridges the gap above. */
function paintGhosts(el: HTMLElement, frontmost: boolean, visible: boolean) {
  for (const ghost of el.querySelectorAll<HTMLElement>(':scope > [data-ghost]')) {
    const style: Record<string, string> =
      ghost.dataset.ghost === 'before'
        ? {
            position: 'absolute',
            inset: '0',
            scale: '1 2',
            'pointer-events': visible ? 'none' : 'auto',
            ...(frontmost && !visible ? { height: 'calc(var(--initial-height) + 80%)' } : {}),
          }
        : {
            position: 'absolute',
            left: '0',
            height: 'calc(var(--gap) + 2px)',
            bottom: '100%',
            width: '100%',
          };
    write(ghost, style, [
      'position',
      'inset',
      'scale',
      'pointer-events',
      'height',
      'left',
      'bottom',
      'width',
    ]);
  }
}

/**
 * UI SDK `holdsProgress`: a closing toast's bar stops where it is, as does a paused one's. Ours:
 * so does one past `max`, whose timer waits (O6).
 */
const holdsProgress = (state: ToastRegionState, toast: ToastRecord | undefined, max: number) =>
  !!toast &&
  (toast.state !== 'open' ||
    state.paused ||
    state.held.includes(toast.id) ||
    state.toasts.indexOf(toast) >= max);

/** UI SDK `buttonAttrs`, written on the pressed element. */
function markPending(el: HTMLElement, pending: boolean) {
  for (const name of ['aria-busy', 'aria-disabled']) {
    if (pending) el.setAttribute(name, 'true');
    else el.removeAttribute(name);
  }
  el.toggleAttribute('data-pending', pending);
}

const timed = (toast: ToastRecord) =>
  // A closing toast keeps its place in the line but never expires again.
  toast.state === 'open' ? toast : { id: toast.id, duration: Infinity, timerKey: 'closed' };

/** Zag's `data-paused`: the region is paused, or the toast persists (loading or Infinity). */
const persistsAttr = (toast: ToastRecord) =>
  toast.type === 'loading' || toast.duration === Infinity;

function createRegion(
  store: Store<ToastRegionState>,
  options: () => ToastRegionOptions,
): ToastRegionApi & { connect(): () => void; applyPauses: () => void } {
  const toastEls = new Map<string, HTMLElement>();
  const heights = new Map<string, number>();
  const mounted = new Set<string>();
  // Entered toasts unbound while still listed (StrictMode's rebind): they bind again mounted.
  const rebound = new Set<string>();
  // Bound progress bars, with the countdown start they were placed for.
  const bars = new Map<string, { el: HTMLElement; began: number }>();
  const pending = new Map<string, number>();
  const running = new WeakSet<HTMLElement>();
  const reasons = new Set<ToastPauseReason>();
  let region: HTMLElement | undefined;
  // The pointer on the region, as the stack sees it, and whether the window is away.
  let pointerWithin = false;
  let windowAway = false;
  // UI SDK ea96a17d: a closing toast takes no pointer, so the pointer on it falls through and the
  // region hears it leave. The stack stays as it was until that toast is gone.
  let pointedToast: string | undefined;
  const closingUnderPointer = new Set<string>();
  let pointerLeft = false;
  // The bound region's leave, run once the last toast closing under the pointer is gone.
  let leave = (): void => undefined;
  let timers: ReturnType<typeof createToastTimers> | undefined;
  let ignoring = false;
  let ignoreFrame = 0;
  // The bound region's check for focus lost with a removed toast (no focusout on removal).
  let afterRemoval = (): void => undefined;

  const toastStore = () => options().store;

  function paint() {
    const { toasts, expanded } = store.get();
    const gap = options().gap ?? 12;
    region?.style.setProperty('--gap', `${gap}px`);
    // A front toast not measured yet (the paint before its bind's measure) keeps the last height:
    // a 0 would start the toasts behind it on a height transition to 0 and back (Zag measures
    // before it writes).
    const firstHeight = heights.get(toasts[0]?.id ?? '');
    if (region && (firstHeight !== undefined || !toasts.length)) {
      write(region, { '--first-height': pixels(firstHeight ?? 0) }, ['--first-height']);
    }
    const max = options().max ?? 3;
    let before = 0;
    let open = 0;
    toasts.forEach((toast, index) => {
      const height = heights.get(toast.id) ?? 0;
      const el = toastEls.get(toast.id);
      if (el) {
        const visible = toast.state === 'open';
        const style = toastStyle({
          index,
          count: toasts.length,
          offset: index * gap + before,
          height,
          mounted: mounted.has(toast.id),
          stacked: expanded,
          visible,
          duration: toast.type === 'loading' ? Number.MAX_SAFE_INTEGER : toast.duration,
        });
        // Behind `max` open toasts: hidden at its stack place, so when one in front starts
        // closing it fades and slides in from there (the DS hides it the same way, by CSS).
        if (open >= max) {
          Object.assign(style, {
            '--opacity': '0',
            visibility: 'hidden',
            'pointer-events': 'none',
          });
        }
        write(el, style, TOAST_KEYS);
        // UI SDK: on the toast too, for a bar that reads it there.
        write(
          el,
          { '--toast-duration': toastPersists(toast) ? undefined : `${toast.duration}ms` },
          ['--toast-duration'],
        );
        el.toggleAttribute('data-mounted', mounted.has(toast.id));
        paintGhosts(el, index === 0, visible);
      }
      before += height;
      if (toast.state === 'open') open += 1;
    });
  }

  // UI SDK e086404b: each option applies at once, also while the pointer or the window is away.
  function applyPauses() {
    setPaused('item-hover', pointerWithin && (options().pauseOnHover ?? true));
    setPaused('window-blur', windowAway && !!options().pauseOnWindowBlur);
  }

  function setPaused(reason: ToastPauseReason, on: boolean) {
    if (on === reasons.has(reason)) return;
    if (on) {
      reasons.add(reason);
      timers?.pause(reason);
    } else {
      reasons.delete(reason);
      timers?.resume(reason);
    }
    store.set({ paused: reasons.size > 0 });
  }

  // Zag `ignoreMouseEventsTemporarily`: the layout shift of a removal fires no enter or leave.
  function ignoreMouse() {
    ignoring = true;
    cancelAnimationFrame(ignoreFrame);
    ignoreFrame = requestAnimationFrame(() => {
      ignoring = false;
      afterRemoval();
    });
  }

  /**
   * UI SDK `placeProgress`: the bar's CSS animation runs the whole duration from the time already
   * gone, so a timer that starts over takes it back and a bar that mounts late picks up midway.
   */
  function placeProgress(id: string) {
    const bar = bars.get(id);
    const toast = store.get().toasts.find(item => item.id === id);
    if (!bar || !toast || toast.state !== 'open' || toastPersists(toast)) return;
    bar.began = timers?.startedAt(id) ?? Number.NaN;
    const gone = timers ? toast.duration - timers.remaining(id) : 0;
    bar.el.style.setProperty('--toast-duration', `${toast.duration}ms`);
    for (const animation of bar.el.getAnimations?.({ subtree: true }) ?? []) {
      if ('animationName' in animation) animation.currentTime = gone;
    }
  }

  function hold(id: string, on: boolean) {
    const count = (pending.get(id) ?? 0) + (on ? 1 : -1);
    if (count > 0) pending.set(id, count);
    else pending.delete(id);
    timers?.hold(id, count > 0);
    const held = [...pending.keys()];
    if (held.join() !== store.get().held.join()) store.set({ held });
  }

  function sync() {
    const toasts = toastStore().toasts();
    const previous = store.get().toasts;
    const max = options().max ?? 3;
    const waited = new Set(previous.slice(max).map(toast => toast.id));
    if (previous.some(toast => !toasts.some(next => next.id === toast.id))) ignoreMouse();
    for (const toast of toasts) {
      const was = previous.find(item => item.id === toast.id);
      if (
        was?.state === 'open' &&
        toast.state !== 'open' &&
        pointerWithin &&
        pointedToast === toast.id
      ) {
        closingUnderPointer.add(toast.id);
      }
    }
    if (closingUnderPointer.size) {
      for (const id of closingUnderPointer) {
        if (!toasts.some(toast => toast.id === id && toast.state !== 'open')) {
          closingUnderPointer.delete(id);
        }
      }
      if (!closingUnderPointer.size && pointerLeft) leave();
    }
    timers?.show(toasts.map(timed));
    for (const id of rebound) if (!toasts.some(toast => toast.id === id)) rebound.delete(id);
    // Zag `collapsedIfEmpty`: one toast or none never stays expanded.
    store.set(toasts.length <= 1 ? { toasts, expanded: false } : { toasts });
    // A restarted countdown (an update's new type or duration) takes its bar back, and one that
    // moved up past `max` puts its bar where its timer resumes.
    toasts.slice(0, max).forEach(toast => {
      if (waited.has(toast.id)) placeProgress(toast.id);
    });
    for (const [id, bar] of bars) {
      if (!Object.is(timers?.startedAt(id), bar.began)) placeProgress(id);
    }
  }

  return {
    applyPauses,
    pause: reason => setPaused(reason, true),
    resume: reason => setPaused(reason, false),
    dismiss: id => toastStore().dismiss(id),
    max: () => options().max ?? 3,
    remaining: id => timers?.remaining(id) ?? 0,
    connect() {
      trackInput();
      timers = createToastTimers(id => toastStore().dismiss(id), undefined, options().max ?? 3);
      for (const reason of reasons) timers.pause(reason);
      for (const id of pending.keys()) timers.hold(id, true);
      const offStore = toastStore().subscribe(sync);
      const offState = store.subscribe(paint);
      // A connected region is the overlay host the shared toaster's entries need (R274).
      const detach = overlays.attachHost('toaster');
      sync();
      return () => {
        detach();
        offStore();
        offState();
        timers?.dispose();
        timers = undefined;
        cancelAnimationFrame(ignoreFrame);
        ignoring = false;
      };
    },
    bindRegion(el) {
      region = el;
      const doc = el.ownerDocument;
      const view = doc.defaultView ?? window;
      let focusWithin = false;
      // Focus that came by Alt+T counts as the keyboard's whatever the last press was.
      let enteredByShortcut = false;
      // Where focus came from when it entered, outside the region (Zag `lastFocusedEl`).
      let lastFocused: HTMLElement | null = null;
      const restoreFocus = () => {
        if (lastFocused?.isConnected) lastFocused.focus({ preventScroll: true });
        lastFocused = null;
      };
      const expand = () => {
        if (!store.get().expanded && store.get().toasts.length > 0) store.set({ expanded: true });
      };
      const collapse = () => {
        if (store.get().expanded) store.set({ expanded: false });
      };
      const onEnter = (event: PointerEvent) => {
        if (ignoring || event.pointerType === 'touch') return;
        pointerLeft = false;
        pointerWithin = true;
        applyPauses();
        expand();
      };
      leave = () => {
        pointerWithin = false;
        applyPauses();
        collapse();
        if (!focusWithin) restoreFocus();
      };
      const onLeave = (event: PointerEvent) => {
        if (ignoring || event.pointerType === 'touch') return;
        pointerLeft = true;
        if (!closingUnderPointer.size) leave();
      };
      const onFocusIn = (event: FocusEvent) => {
        if (!focusWithin) {
          focusWithin = true;
          const from = event.relatedTarget;
          if (from instanceof HTMLElement && !el.contains(from)) lastFocused = from;
        }
        // UI SDK ea96a17d: a press focuses the button it lands on, which would hold the stack open
        // and paused until a press somewhere else; only keyboard focus counts.
        const source = sourceOf();
        const keyboard = enteredByShortcut || source === 'keyboard' || source === 'virtual';
        setPaused('focus-in', keyboard);
        if (keyboard) expand();
      };
      const blur = () => {
        focusWithin = false;
        enteredByShortcut = false;
        setPaused('focus-in', false);
        // Focus that came from an open modal goes back at once: waiting for the pointer to leave
        // (Zag `lastFocusedEl`) would leave keyboard focus outside the modal (Task 16 B7, R150).
        if (insideActiveTrap(lastFocused)) restoreFocus();
        if (pointerWithin) return;
        collapse();
        restoreFocus();
      };
      // Focus going nowhere, or a focused toast removed: checked once that's done (UI SDK).
      const checkFocus = () => {
        if (focusWithin && !el.contains(doc.activeElement)) blur();
      };
      afterRemoval = checkFocus;
      const onFocusOut = (event: FocusEvent) => {
        const to = event.relatedTarget;
        if (to instanceof Node && el.contains(to)) return;
        queueMicrotask(checkFocus);
      };
      // Zag's hotkey: Alt + the T key, by code, in capture.
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.altKey && event.code === 'KeyT') {
          queueMicrotask(() => {
            enteredByShortcut = true;
            el.focus();
          });
        }
      };
      // O2: Zag's page-idle pause never ran; a hidden page pauses here.
      const onVisibility = () => setPaused('page-hide', doc.visibilityState === 'hidden');
      // UI SDK `watchAttention`: focus moving into an iframe on the page leaves the window too.
      let blurTimer = 0;
      const onWindowBlur = () => {
        clearTimeout(blurTimer);
        blurTimer = window.setTimeout(() => {
          if (doc.activeElement?.tagName === 'IFRAME') return;
          windowAway = true;
          applyPauses();
        });
      };
      const onWindowFocus = () => {
        clearTimeout(blurTimer);
        windowAway = false;
        applyPauses();
      };
      el.addEventListener('pointerenter', onEnter);
      el.addEventListener('pointermove', onEnter);
      el.addEventListener('pointerleave', onLeave);
      el.addEventListener('focusin', onFocusIn);
      el.addEventListener('focusout', onFocusOut);
      doc.addEventListener('keydown', onKeyDown, true);
      doc.addEventListener('visibilitychange', onVisibility);
      view.addEventListener('blur', onWindowBlur);
      view.addEventListener('focus', onWindowFocus);
      onVisibility();
      // Inside every layer for its whole mounted life: pressing a toast dismisses no popover, and a
      // modal opened later keeps it out of its inert.
      const release = bindPersistentLayer(el);
      paint();
      return () => {
        el.removeEventListener('pointerenter', onEnter);
        el.removeEventListener('pointermove', onEnter);
        el.removeEventListener('pointerleave', onLeave);
        el.removeEventListener('focusin', onFocusIn);
        el.removeEventListener('focusout', onFocusOut);
        doc.removeEventListener('keydown', onKeyDown, true);
        doc.removeEventListener('visibilitychange', onVisibility);
        view.removeEventListener('blur', onWindowBlur);
        view.removeEventListener('focus', onWindowFocus);
        clearTimeout(blurTimer);
        release();
        pointerWithin = false;
        windowAway = false;
        closingUnderPointer.clear();
        for (const reason of Array.from(reasons)) setPaused(reason, false);
        collapse();
        if (region === el) {
          region = undefined;
          afterRemoval = () => undefined;
          leave = () => undefined;
        }
      };
    },
    pressAction(el, id, { onAction, dismiss = true }, event) {
      if (running.has(el)) return;
      actionErrors.delete(el);
      let silence: (() => void) | undefined;
      runAction(details => onAction?.(event, details), changeSource('action', event), {
        pending(on) {
          if (on) running.add(el);
          else running.delete(el);
          markPending(el, on);
          silence?.();
          silence = on ? announcePending(options().pendingAnnouncement) : undefined;
          hold(id, on);
        },
        done() {
          if (dismiss) toastStore().dismiss(id);
        },
        failed(error) {
          actionErrors.set(el, error);
          options().onActionError?.(error, id);
        },
      });
    },
    bindProgress(el, id) {
      bars.set(id, { el, began: Number.NaN });
      placeProgress(id);
      return () => {
        if (bars.get(id)?.el === el) bars.delete(id);
      };
    },
    bindToast(el, id) {
      toastEls.set(id, el);
      let bound = true;
      const measure = () => {
        if (!bound || !el.isConnected) return;
        const height = naturalHeight(el);
        if (Object.is(heights.get(id), height)) return;
        heights.set(id, height);
        paint();
      };
      // The toast's height is fixed by the stack, so its children tell when the content reflows.
      const resizes =
        typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
      resizes?.observe(el);
      for (const child of el.children) resizes?.observe(child);
      const onPointerEnter = () => {
        pointedToast = id;
      };
      const onPointerLeave = () => {
        if (pointedToast === id) pointedToast = undefined;
      };
      el.addEventListener('pointerenter', onPointerEnter);
      el.addEventListener('pointerleave', onPointerLeave);
      // Ours: the start style (hidden, a full height down) goes on before anything reads the
      // toast's layout. A read without it (measure below, or a child's bind) resolves the toast
      // visible in place, and the variables would then transition it out and back in, with no
      // enter. A transition such a read already started is dropped, so the enter starts hidden.
      // A toast bound again (see `rebound`) starts mounted instead, at its place, nothing
      // transitioning.
      const again = rebound.delete(id);
      if (again) mounted.add(id);
      paint();
      dropTransitions(el);
      measure();
      paint();
      if (again) dropTransitions(el);
      // Zag `setMounted`: one frame later, for the enter transition.
      const frame = requestAnimationFrame(() => {
        mounted.add(id);
        paint();
      });
      return () => {
        bound = false;
        cancelAnimationFrame(frame);
        resizes?.disconnect();
        el.removeEventListener('pointerenter', onPointerEnter);
        el.removeEventListener('pointerleave', onPointerLeave);
        if (toastEls.get(id) === el) {
          // An entered toast unbound while still listed (StrictMode's rebind) comes back in place.
          if (mounted.has(id) && store.get().toasts.some(toast => toast.id === id)) rebound.add(id);
          toastEls.delete(id);
          heights.delete(id);
          mounted.delete(id);
          paint();
        }
      };
    },
  };
}

const toastProps = slotProps<{ value: string; closable?: boolean }>({
  value: true,
  closable: true,
});

// The enclosing toast's id, a key that never reaches the DOM.
const keyProps = slotProps<{ value?: string }>({ value: true });

const keyed = (store: Store<ToastRegionState>, list: 'titled' | 'described', key = '') => {
  store.set({ [list]: [...store.get()[list], key] });
  return () => store.set({ [list]: store.get()[list].filter(id => id !== key) });
};

/**
 * A toast region on a `ToastStore` (Zag's bottom-placed group, R158). The region is the `root`
 * slot: a persistent layer, Alt+T focuses it, the pointer or keyboard focus inside expands the
 * stack and pauses every timer (`pauseOnHover`, `pauseOnWindowBlur`; a hidden page pauses too, O2). One `toast` part per toast (`value` = its id): one
 * behind `max` open toasts is hidden at its stack place with its timer stopped (O6), and shows
 * from there once one in front starts closing. Stack geometry is written as Zag's
 * CSS variables in `bind`, on the toast and its two `[data-ghost]` children, without a render.
 * @experimental
 */
export const toastRegion = definePrimitive({
  name: 'toast',
  state: (options: ToastRegionOptions): ToastRegionState => ({
    expanded: false,
    paused: false,
    toasts: options.store.toasts(),
    held: [],
    titled: [],
    described: [],
  }),
  controlled: [],
  options: {
    store: 'value',
    label: 'string',
    gap: 'number',
    max: 'number',
    onActionError: 'callback',
    pendingAnnouncement: 'string',
    pauseOnHover: 'boolean',
    pauseOnWindowBlur: 'boolean',
  },
  api: (ctx): ToastRegionApi => {
    const region = createRegion(ctx.store, ctx.options);
    ctx.onConnect(() => {
      const disconnect = region.connect();
      const offOptions = ctx.onOptions(region.applyPauses);
      return () => {
        offOptions();
        disconnect();
      };
    });
    return region;
  },
  // After UI SDK 2087c1e4: an empty region is no component to an agent.
  agent: {
    // UI SDK c0159a7b: an agent holds the timers while it reads, for its own reason.
    actions: { pause: (api, reason?: string) => api.pause(reason ?? 'agent') },
    read: state => ({ toasts: state.toasts.length }),
    shown: state => state.toasts.length > 0,
  },
  slots: {
    root: {
      role: 'region',
      attrs: (state, { props }) => ({
        tabIndex: -1,
        'aria-label': typeof props.label === 'string' ? props.label : 'Notifications',
        'aria-keyshortcuts': 'Alt+T',
        'aria-live': 'polite',
        'aria-relevant': 'additions text',
        'aria-atomic': 'false',
        style: {
          position: 'fixed',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          zIndex: MAX_Z_INDEX,
          bottom: 'max(env(safe-area-inset-bottom, 0px), 1rem)',
          insetInlineStart: 'calc(env(safe-area-inset-left, 0px) + 1rem)',
          insetInlineEnd: 'calc(env(safe-area-inset-right, 0px) + 1rem)',
          '--viewport-offset-left': '1rem',
          '--viewport-offset-right': '1rem',
          '--viewport-offset-top': '1rem',
          '--viewport-offset-bottom': '1rem',
          ...(state.toasts.length ? {} : { pointerEvents: 'none' }),
        },
      }),
      bind: (el, { api }) => api.bindRegion(el),
    },
    toast: {
      role: 'status',
      props: toastProps,
      present: (state, { key }) => state.toasts.some(toast => toast.id === key),
      attrs: (state, { key, id }) => {
        const index = state.toasts.findIndex(toast => toast.id === key);
        const toast = state.toasts[index];
        return {
          'aria-atomic': 'true',
          tabIndex: 0,
          'aria-labelledby': state.titled.includes(key ?? '') ? id('title', key) : undefined,
          'aria-describedby': state.described.includes(key ?? '')
            ? id('description', key)
            : undefined,
          'data-state': toast?.state,
          'data-type': toast?.type,
          'data-first': index === 0 ? '' : undefined,
          'data-stack': state.expanded ? '' : undefined,
          'data-paused':
            state.paused || (toast && (persistsAttr(toast) || state.held.includes(toast.id)))
              ? ''
              : undefined,
        };
      },
      on: {
        // O4: Escape respects `closable` (and, as Zag, a press another layer already took).
        keydown: (event, ctx) => {
          if (event.key !== 'Escape' || ctx.props.closable === false || !ctx.key) return;
          event.preventDefault();
          ctx.api.dismiss(ctx.key);
        },
      },
      bind: (el, { api, key }) => api.bindToast(el, key ?? ''),
    },
    title: {
      props: keyProps,
      attrs: (_state, { id, key }) => ({ id: id('title', key) }),
      bind: (_el, { store, key }) => keyed(store, 'titled', key),
    },
    description: {
      props: keyProps,
      attrs: (_state, { id, key }) => ({ id: id('description', key) }),
      bind: (_el, { store, key }) => keyed(store, 'described', key),
    },
    // UI SDK's Action: a press runs `onAction`, then dismisses the toast (`dismiss`, default true).
    action: {
      props: slotProps<ToastActionProps>({ value: true, onAction: 'action', dismiss: 'boolean' }),
      typeOnButtonHost: true,
      attrs: () => ({ type: 'button' }),
      press: (ctx, event) => {
        if (ctx.key) ctx.api.pressAction(ctx.el, ctx.key, ctx.props, event);
      },
    },
    // UI SDK's Progress: only for a toast that runs out; run it with a CSS animation over
    // `--toast-duration`, paused on `[data-paused]`.
    progress: {
      props: keyProps,
      present: (state, { key }) => {
        const toast = state.toasts.find(item => item.id === key);
        return !!toast && !toastPersists(toast);
      },
      attrs: (state, { key, api }) => ({
        'aria-hidden': 'true',
        'data-paused': holdsProgress(
          state,
          state.toasts.find(item => item.id === key),
          api.max(),
        )
          ? ''
          : undefined,
      }),
      bind: (el, { api, key }) => api.bindProgress(el, key ?? ''),
    },
    close: {
      props: keyProps,
      typeOnButtonHost: true,
      attrs: () => ({ type: 'button' }),
      on: {
        click: (_event, ctx) => {
          if (ctx.key) ctx.api.dismiss(ctx.key);
        },
      },
    },
  },
});
