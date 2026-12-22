// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Drawer: a dialog presented as a sheet (`components/drawer/drawer.ts` and `drawer-api.ts`). Our
// dialog's state, api and parts (focus trap, layers, dismissal, scroll lock, nesting, Close
// actions, `open()`) plus the sheet: a side, snap points, dragging to move or dismiss it, a handle
// the keyboard can use, and the backdrop's opacity. Ours: no controller-only triggers or outlets,
// no `modalAbove`, `driver`, `physics`, `themeColor` or `preventEdgeSwipe`; and a resize handle with
// a `size` triad, from the lab Drawer's width primitive, so a side panel can be dragged wider.

import { bindDrag } from '../../behaviors/drag-and-drop/drag';
import { createDismissal } from '../../behaviors/popups-and-layers/dismissal';
import type { Layer } from '../../behaviors/popups-and-layers/layers';
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import { createCommit } from '../../kernel/dispatch';
import type {
  ChangeDetails,
  CommitDetails,
  PrimitiveContext,
  SlotDefinition,
  SlotInputs,
} from '../../kernel/types';
import {
  type DialogApi,
  type DialogOptions,
  type DialogReason,
  type DialogState,
  dialog,
} from '../dialog/dialogPrimitive';
import {
  attachSheet,
  type DrawerSide,
  hostStyle,
  isVertical,
  type PhysicalSide,
  physicalSide,
  type Sheet,
  towardEdge,
} from './sheet';
import { findSnapIndex, type SnapPoint } from './snapPoints';

/**
 * Why a drawer opened or closed: a dialog's reasons and `swipe`.
 * @experimental
 */
export type DrawerReason = DialogReason | 'swipe';

/**
 * Why a drawer moved to another snap point.
 * @experimental
 */
export type DrawerSnapPointReason = 'swipe' | 'handle-press' | 'handle-key' | 'imperative';

/**
 * Why a drawer's size changed: a resize handle dragged or stepped with the keys, or `setSize`.
 * @experimental
 */
export type DrawerSizeReason = 'drag' | 'step-key' | 'imperative';

/** @experimental */
export interface DrawerOptions extends Omit<DialogOptions, 'onOpenChange'> {
  /** Called before it opens or closes; `details.reason` is `swipe` for a drag that dismissed it. */
  onOpenChange?: (open: boolean, details: ChangeDetails<DrawerReason>) => void;
  /**
   * The edge it comes from; `start` and `end` follow the writing direction.
   * @defaultValue "bottom"
   */
  side?: DrawerSide;
  /**
   * Where it can rest, from its edge: a fraction of the screen up to 1, pixels above 1, `"…px"`,
   * `"…rem"`, `"…%"`, or `"content"` for its own size. None is larger than the drawer, which you size with CSS.
   * @defaultValue ["content"]
   */
  snapPoints?: SnapPoint[];
  /** The snap point it rests on; pass it with `onSnapPointChange` to control it. */
  snapPoint?: SnapPoint | null;
  /** The snap point it opens at, uncontrolled, each time. Default: the first of `snapPoints`. */
  defaultSnapPoint?: SnapPoint;
  /**
   * Who moves it in and out. `sheet` slides it from its edge, follows a drag and rests on snap
   * points. `css` leaves it to the page's CSS, as a dialog does: nothing writes its `translate` or
   * the backdrop's opacity, it can't be dragged, and it unmounts once its `data-state="closed"`
   * animations end. The handle and snap points need `sheet`. Read when the content mounts.
   * @defaultValue "sheet"
   */
  motion?: 'sheet' | 'css';
  /** Called before it moves to another snap point; `details.cancel()` springs it back. */
  onSnapPointChange?: (point: SnapPoint, details: ChangeDetails<DrawerSnapPointReason>) => void;
  /** Its size along its axis (the width of a side drawer), px or a CSS length, controlled. */
  size?: number | string;
  /** Its starting size, uncontrolled; unset leaves it to CSS. */
  defaultSize?: number | string;
  /** Called before each resize step lands; `details.cancel()` keeps the size. */
  onSizeChange?: (size: number, details: ChangeDetails<DrawerSizeReason>) => void;
  /** Called once a resize ends, with the last size that landed. */
  onSizeCommit?: (size: number, details: CommitDetails<DrawerSizeReason>) => void;
  /**
   * The smallest size a resize handle goes to, in px.
   * @defaultValue 0
   */
  minSize?: number;
  /**
   * The largest size a resize handle goes to, in px.
   * @defaultValue the screen along its axis
   */
  maxSize?: number;
}

/** @experimental */
export type DrawerState = DialogState & {
  /** The edge it comes from on screen, `start` and `end` resolved (left to right until bound). */
  side: PhysicalSide;
  /** Whether the content reads right to left, once bound. */
  rtl: boolean;
  /** The snap point it rests on or moves to; null while closed and unchosen. */
  snapPoint: SnapPoint | null;
  /** Its index among the measured snap points, ascending, or -1 before they're measured. */
  snapIndex: number;
  snapCount: number;
  /** A pointer is dragging the sheet. */
  dragging: boolean;
  size: number | string | undefined;
  /** The resize handle's bounds, from `minSize` and `maxSize` (unset: the screen). */
  minSize: number;
  maxSize: number | undefined;
  /** A resize handle is being dragged. */
  resizing: boolean;
};

/** @experimental */
export interface DrawerApi extends DialogApi {
  /** Opens or closes it through `onOpenChange`; false when canceled. */
  setOpen(open: boolean, reason?: DrawerReason, event?: Event): boolean;
  getSnapPoint(): SnapPoint | null;
  /** Moves it to a snap point; while closed, it opens there next. False when canceled. */
  setSnapPoint(point: SnapPoint, reason?: DrawerSnapPointReason, event?: Event): boolean;
  /** Resizes it, clamped to `minSize` and `maxSize`; false when canceled. */
  setSize(size: number, reason?: DrawerSizeReason, event?: Event): boolean;
  /** For the handle: `cycle` goes to the next larger snap point and wraps; the rest step or jump. */
  stepHandle(
    action: 'cycle' | 'expand' | 'collapse' | 'first' | 'last',
    reason: DrawerSnapPointReason,
    event?: Event,
  ): void;
  /** For the resize handle: a pointer press, and its keys. */
  pressResize(el: HTMLElement, event: PointerEvent): void;
  resizeKey(event: KeyboardEvent): void;
  /** For the parts: the content, which the sheet moves. */
  bindDrawerContent(el: HTMLElement, parent: () => Layer | null): () => void;
}

const defaultSnap = (options: DrawerOptions): SnapPoint =>
  options.defaultSnapPoint ?? options.snapPoints?.[0] ?? 'content';

/** The keys that move a handle toward a larger (`expand`) or a smaller extent, per side. */
const handleKeys: Record<PhysicalSide, Record<string, 'expand' | 'collapse'>> = {
  bottom: { ArrowUp: 'expand', ArrowDown: 'collapse' },
  top: { ArrowDown: 'expand', ArrowUp: 'collapse' },
  left: { ArrowRight: 'expand', ArrowLeft: 'collapse' },
  right: { ArrowLeft: 'expand', ArrowRight: 'collapse' },
};

/** The snap point index a handle action goes to (`stepSnapIndex` upstream). */
function stepSnapIndex(
  index: number,
  count: number,
  action: 'cycle' | 'expand' | 'collapse' | 'first' | 'last',
) {
  if (count === 0) return -1;
  if (action === 'first') return 0;
  if (action === 'last') return count - 1;
  if (action === 'cycle') return (index + 1) % count;
  if (action === 'expand') return Math.min(count - 1, index + 1);
  return Math.max(0, index - 1);
}

// The size step of a resize handle's arrow key, and with Shift.
const SIZE_STEP = 10;
const SIZE_STEP_LARGE = 50;

const AUTO: Record<string, string> = { pointerEvents: 'auto' };

const present = (on: boolean) => (on ? '' : undefined);

// Dialog's slots, as the drawer's: they read only Dialog's state and api, which the drawer's extend.
// Each keeps its declared props, so `DrawerClose` takes `action` and `value` and `DrawerTrigger`
// its `shortcut`, as Dialog's parts do.
type AsDrawerSlots<T> = {
  [K in keyof T]: SlotDefinition<DrawerState, DrawerApi, unknown, SlotInputs<T[K]>>;
};
const shared = dialog.config.slots as unknown as AsDrawerSlots<typeof dialog.config.slots>;

/**
 * Drawer: a dialog that slides in from an edge as a sheet that rests on snap points, follows a
 * drag, and closes when swiped toward its edge. Its content is a dialog's: focus, layers, nesting
 * and Close parts behave the same. A resize handle can change its size.
 * @experimental
 */
export const drawer = definePrimitive({
  name: 'drawer',
  state: (options: DrawerOptions): DrawerState => {
    const base = dialog.config.state(options as DialogOptions);
    return {
      ...base,
      side: physicalSide(options.side ?? 'bottom', false),
      rtl: false,
      snapPoint:
        options.snapPoint !== undefined
          ? options.snapPoint
          : base.open
            ? defaultSnap(options)
            : null,
      snapIndex: -1,
      snapCount: options.snapPoints?.length ?? 1,
      dragging: false,
      size: options.size ?? options.defaultSize,
      minSize: options.minSize ?? 0,
      maxSize: options.maxSize,
      resizing: false,
    };
  },
  sync: (options, stored) => ({
    ...dialog.config.sync?.(options as DialogOptions, stored),
    side: physicalSide(options.side ?? 'bottom', stored.rtl),
    minSize: options.minSize ?? 0,
    maxSize: options.maxSize,
  }),
  controlled: ['open', 'snapPoint', 'size'],
  commits: ['size'],
  options: {
    ...dialog.config.options,
    side: 'string',
    motion: 'string',
    snapPoints: 'value',
    snapPoint: 'value',
    defaultSnapPoint: 'value',
    onSnapPointChange: 'callback',
    size: 'value',
    defaultSize: 'value',
    onSizeChange: 'callback',
    onSizeCommit: 'callback',
    minSize: 'number',
    maxSize: 'number',
  },
  api: (ctx): DrawerApi => {
    const base = dialog.config.api(ctx as unknown as PrimitiveContext<DialogOptions, DialogState>);
    const { store, options } = ctx;
    const change = createChange(ctx);
    const commit = createCommit(ctx);
    let sheet: Sheet | undefined;
    let content: HTMLElement | null = null;
    let backdrop: HTMLElement | null = null;
    // A drawer open from the start doesn't rise as the page loads.
    let entrance = !store.get().open;
    // Whether the snap point was set while closed, so it's where it opens next.
    let chosenWhileClosed = false;
    const setOpen = base.setOpen as DrawerApi['setOpen'];
    // A swipe is a dismissal `dismissible` refuses; so is any close while a Close action runs.
    const swipe = createDismissal(options, {
      refusal: reason => (store.get().running && reason !== 'parent-close' ? 'silent' : undefined),
    });
    const snapTo = (point: SnapPoint, reason: DrawerSnapPointReason, event?: Event) =>
      change('snapPoint', point, { reason, event });

    const clampSize = (size: number) => {
      const { minSize = 0, maxSize } = options();
      const view = content?.ownerDocument.defaultView;
      const room = view
        ? isVertical(store.get().side)
          ? view.innerHeight
          : view.innerWidth
        : Infinity;
      return Math.round(Math.min(Math.max(size, minSize), maxSize ?? room));
    };
    const setSize = (size: number, reason: DrawerSizeReason = 'imperative', event?: Event) =>
      change('size', clampSize(size), { reason, event });
    const measuredSize = () => {
      const { size } = store.get();
      if (typeof size === 'number') return size;
      if (!content) return 0;
      return isVertical(store.get().side) ? content.offsetHeight : content.offsetWidth;
    };

    ctx.onConnect(() => {
      let { open, mounted, snapPoint } = store.get();
      return store.subscribe(() => {
        const state = store.get();
        if (state.open !== open) {
          open = state.open;
          if (open) {
            chosenWhileClosed = false;
            if (options().snapPoint === undefined && state.snapPoint === null) {
              store.set({ snapPoint: defaultSnap(options()) });
            }
            // Opened again during its exit: the bound sheet rises from where it is.
            if (sheet && content?.isConnected) sheet.open(true);
          } else {
            entrance = true;
            sheet?.close();
          }
        }
        const next = store.get();
        if (next.snapPoint !== snapPoint) {
          snapPoint = next.snapPoint;
          if (!next.open) chosenWhileClosed = snapPoint !== null;
          else sheet?.snapTo(snapPoint);
        }
        // Uncontrolled, it opens at its default again once it has unmounted.
        const unmounted = mounted && !next.mounted;
        mounted = next.mounted;
        if (
          unmounted &&
          !next.open &&
          !chosenWhileClosed &&
          options().snapPoint === undefined &&
          next.snapPoint !== null
        ) {
          store.set({ snapPoint: null });
        }
      });
    });

    // New snap points that leave out an uncontrolled snap point move it to the default, or to their first.
    ctx.onConnect(() => {
      let points = String(options().snapPoints);
      return ctx.onOptions(() => {
        const given = options();
        if (String(given.snapPoints) === points) return;
        points = String(given.snapPoints);
        const point = store.get().snapPoint;
        if (given.snapPoint === undefined && point !== null) {
          const list = given.snapPoints ?? ['content'];
          const kept = (entry: SnapPoint) => list.some(other => String(other) === String(entry));
          if (!kept(point)) {
            const fallback = defaultSnap(given);
            store.set({
              snapPoint: kept(fallback) || !list.length ? fallback : (list[0] ?? fallback),
            });
          }
        }
        if (store.get().open) sheet?.snapTo(store.get().snapPoint);
      });
    });

    return {
      ...base,
      setOpen,
      getSnapPoint: () => store.get().snapPoint,
      setSnapPoint: (point, reason, event) => snapTo(point, reason ?? 'imperative', event),
      setSize,
      stepHandle(action, reason, event) {
        const resolved = sheet?.resolved() ?? [];
        const index = stepSnapIndex(
          findSnapIndex(resolved, store.get().snapPoint),
          resolved.length,
          action,
        );
        const point = resolved[index];
        if (point) snapTo(point.value, reason, event);
      },
      bindBackdrop(el) {
        backdrop = el;
        const unbind = base.bindBackdrop(el);
        return () => {
          unbind();
          if (backdrop === el) backdrop = null;
        };
      },
      bindDrawerContent(el, parent) {
        content = el;
        const rtl = getComputedStyle(el).direction === 'rtl';
        store.set({ rtl, side: physicalSide(options().side ?? 'bottom', rtl) });
        const unbind = base.bindContent(el, parent);
        const unbindContent = () => {
          unbind();
          if (content === el) content = null;
        };
        sheet?.destroy();
        sheet = undefined;
        // CSS moves it: no sheet; the dialog's presence waits for the exit animations.
        if (options().motion === 'css') return unbindContent;
        const own: Sheet = attachSheet(el, {
          side: () => store.get().side,
          snapPoints: () => options().snapPoints ?? ['content'],
          snapPoint: () => store.get().snapPoint,
          dismissible: () => options().dismissible ?? true,
          backdrop: () => backdrop,
          onSnap: (point, event) => {
            snapTo(point, 'swipe', event);
          },
          onDismiss: event => {
            if (swipe.allows('swipe', event)) {
              setOpen(false, 'swipe', event);
              return;
            }
            // A refused swipe settles on the smallest snap point (`attempt-dismiss` upstream).
            const smallest = own.resolved()[0];
            if (smallest && findSnapIndex(own.resolved(), store.get().snapPoint) !== 0) {
              snapTo(smallest.value, 'swipe', event);
            }
          },
          onDrag: dragging => store.set({ dragging }),
          onLayout: resolved =>
            store.set({
              snapCount: resolved.length,
              snapIndex: findSnapIndex(resolved, store.get().snapPoint),
            }),
        });
        sheet = own;
        if (store.get().open) own.open(entrance);
        entrance = true;
        // The index follows the snap point as it moves, measured or not.
        const offIndex = store.subscribe(() => {
          const index = findSnapIndex(own.resolved(), store.get().snapPoint);
          if (index !== store.get().snapIndex) store.set({ snapIndex: index });
        });
        return () => {
          offIndex();
          own.destroy();
          if (sheet === own) sheet = undefined;
          unbindContent();
        };
      },
      pressResize(handle, event) {
        if (event.button !== 0 || !content) return;
        event.preventDefault();
        const side = store.get().side;
        // A move away from the edge grows it.
        const grow = -towardEdge(side);
        const along = (e: PointerEvent) => (isVertical(side) ? e.clientY : e.clientX) * grow;
        const origin = along(event);
        const start = measuredSize();
        let landed = start;
        let last: Event | undefined;
        store.set({ resizing: true });
        bindDrag(handle, event, {
          coalesce: true,
          onMove: ({ event: moved }) => {
            last = moved;
            const next = clampSize(start + along(moved) - origin);
            if (next !== landed && setSize(next, 'drag', moved)) landed = next;
          },
          onEnd: () => {
            store.set({ resizing: false });
            commit('size', landed, { reason: 'drag', event: last });
          },
        });
      },
      resizeKey(event) {
        const side = store.get().side;
        const direction = handleKeys[side][event.key];
        const { minSize = 0, maxSize } = options();
        let next: number | undefined;
        if (direction) {
          const step = event.shiftKey ? SIZE_STEP_LARGE : SIZE_STEP;
          next = measuredSize() + (direction === 'expand' ? step : -step);
        } else if (event.key === 'Home') next = minSize;
        else if (event.key === 'End') next = maxSize ?? Infinity;
        if (next === undefined) return;
        event.preventDefault();
        if (setSize(next, 'step-key', event)) {
          commit('size', clampSize(next), { reason: 'step-key', event });
        }
      },
    };
  },
  agent: {
    actions: {
      setOpen: (api, open: boolean) => (open ? api.setOpen(true) : api.dismiss()),
      setSnapPoint: (api, point: SnapPoint) => api.setSnapPoint(point),
      setSize: (api, size: number) => api.setSize(size),
    },
    reveals: false,
  },
  slots: {
    root: shared.root,
    trigger: shared.trigger,
    title: shared.title,
    description: shared.description,
    close: shared.close,
    backdrop: {
      ...shared.backdrop,
      attrs: (s, view) => ({
        ...shared.backdrop.attrs?.(s, view),
        'data-side': s.side,
        'data-dragging': present(s.dragging),
      }),
    },
    // The full-screen element the sheet sits in, against its edge.
    positioner: {
      ...shared.positioner,
      attrs: s => ({ 'data-side': s.side, style: hostStyle(s.side, s.rtl) }),
    },
    content: {
      ...shared.content,
      attrs: (s, view) => {
        const size = typeof s.size === 'number' ? `${s.size}px` : s.size;
        return {
          ...shared.content.attrs?.(s, view),
          'data-side': s.side,
          'data-snap-point': s.snapPoint === null ? undefined : String(s.snapPoint),
          'data-expanded': present(s.snapCount > 0 && s.snapIndex === s.snapCount - 1),
          'data-dragging': present(s.dragging),
          'data-resizing': present(s.resizing),
          style: size === undefined ? AUTO : { pointerEvents: 'auto', '--drawer-size': size },
        };
      },
      bind: (el, ctx) => {
        // The dialog content's bind, then the sheet on it.
        const props = ctx.props as { parentLayer?: () => Layer | null };
        return ctx.api.bindDrawerContent(el, () => props.parentLayer?.() ?? null);
      },
    },
    /**
     * The grabber: a press goes to the next larger snap point, wrapping; arrow keys along the axis
     * step without wrapping; Home and End go to the smallest and the largest. Name it.
     */
    handle: {
      typeOnButtonHost: true,
      attrs: (s, view) => ({
        type: 'button',
        'aria-controls': s.mounted ? view.id('content') : undefined,
        'data-snap-point': s.snapPoint === null ? undefined : String(s.snapPoint),
        'data-expanded': present(s.snapCount > 0 && s.snapIndex === s.snapCount - 1),
        'data-drawer-handle': '',
      }),
      press: (ctx, event) => ctx.api.stepHandle('cycle', 'handle-press', event),
      on: {
        keydown: (event, ctx) => {
          const action =
            event.key === 'Home'
              ? 'first'
              : event.key === 'End'
                ? 'last'
                : handleKeys[ctx.store.get().side][event.key];
          if (!action) return;
          event.preventDefault();
          ctx.api.stepHandle(action, 'handle-key', event);
        },
      },
      bind: el => {
        // A touch drag on the handle moves the drawer, never the page.
        el.style.touchAction = 'none';
        return () => el.style.removeProperty('touch-action');
      },
    },
    /**
     * A separator on the drawer's inner edge that resizes it: a drag along the axis, the arrow keys
     * (Shift for larger steps), Home and End. Name it, like "Resize".
     */
    'resize-handle': {
      attrs: (s, view) => ({
        role: 'separator',
        tabIndex: 0,
        'aria-orientation': isVertical(s.side) ? 'horizontal' : 'vertical',
        'aria-controls': s.mounted ? view.id('content') : undefined,
        'aria-valuenow': typeof s.size === 'number' ? s.size : undefined,
        'aria-valuemin': s.minSize,
        'aria-valuemax': s.maxSize,
        'data-side': s.side,
        'data-resizing': present(s.resizing),
        'data-drawer-no-drag': '',
      }),
      on: {
        pointerdown: (event, ctx) => ctx.api.pressResize(ctx.el, event),
        keydown: (event, ctx) => ctx.api.resizeKey(event),
      },
      bind: el => {
        el.style.touchAction = 'none';
        return () => el.style.removeProperty('touch-action');
      },
    },
  },
});
