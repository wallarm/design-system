// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A resizable group's state and what it does: panels joining, drags, keys,
// collapsing, saving and the controller. The parts and their attributes are in
// resizablePrimitive.ts, the pure layout rules in resizableLayout.ts.
// Ours: the kernel lays a controlled `layout` over the store, so no derived
// state applies it; what panels and handles show is worked out on read
// (`shown`), once per change to what it comes from. A disabled panel locks the
// handles beside it, `doubleClick: 'reset'` puts a panel back to its
// `defaultSize` (react-resizable-panels'), and F6 / Shift+F6 move between a
// group's handles.
import { createChange } from '../../kernel/createChange';
import { createCommit } from '../../kernel/dispatch';
import { currentCause } from '../../kernel/source';
import type { PrimitiveContext } from '../../kernel/types';
import { isRTL, type PanelProps, resizableDom } from './resizableDom';
import {
  allHandleBounds,
  at,
  carryLayout,
  constraintsOf,
  endDelta,
  fitLayout,
  homeDelta,
  initialLayout,
  isAbsolute,
  isCollapsed,
  keyDelta,
  type PanelConstraints,
  type ResizableSize,
  resizeAt,
  resizePanel,
  sameLayout,
  sameSize,
  toggleTarget,
  toPercent,
} from './resizableLayout';
import type {
  ResizableChangeOptions,
  ResizableLayoutChangeReason,
  ResizableOptions,
} from './resizablePrimitive';
import { loadLayout, saveLayout } from './resizableStorage';

/**
 * The primitive's full state: the public `ResizableState` plus the key steps, each panel's
 * constraints and the panel each handle follows. Exported so a `createParts(resizable, …)` type can
 * be named.
 * @experimental
 */
export type State = {
  orientation: 'horizontal' | 'vertical';
  disabled: boolean;
  // Disabled by a fieldset around it.
  formDisabled: boolean;
  step: number;
  largeStep: number;
  // Each panel's size in percent, in panel order. Drags write it every frame,
  // and the parts paint it straight to the panels' styles, without a render.
  layout: number[];
  // The panels' ids, in order.
  ids: string[];
  constraints: PanelConstraints[];
  // Which panel each handle follows, by the handle's key.
  handles: Record<string, number>;
  // The handle under the pointer, or within its hit area.
  hovering: string | null;
  // The handle being dragged.
  dragging: string | null;
};

// What a handle's separator says: the panel before it, its size and how far
// it can go, and whether its own `disabled` prop stops it.
type HandleValue = {
  panel: string;
  now: number;
  min: number;
  max: number;
  disabled: boolean;
};

/** @internal */
export function settings(options: ResizableOptions) {
  return {
    orientation:
      options.orientation === 'vertical' ? ('vertical' as const) : ('horizontal' as const),
    disabled: !!options.disabled,
    step: options.step ?? 1,
    largeStep: options.largeStep ?? 10,
  };
}

const sameRecord = (a: Record<string, number>, b: Record<string, number>) => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => a[key] === b[key]);
};

const sameConstraints = (a: readonly PanelConstraints[], b: readonly PanelConstraints[]) =>
  a.length === b.length &&
  a.every((panel, index) => {
    const other = at(b, index);
    return (
      sameSize(panel.min, other.min) &&
      sameSize(panel.max, other.max) &&
      sameSize(panel.collapsed, other.collapsed) &&
      panel.collapsible === other.collapsible &&
      panel.initial === other.initial
    );
  });

const sameHandleValue = (a: HandleValue, b: HandleValue) =>
  a.panel === b.panel &&
  sameSize(a.now, b.now) &&
  sameSize(a.min, b.min) &&
  sameSize(a.max, b.max) &&
  a.disabled === b.disabled;

// Every panel's size and handle's value for a state, keeping the values that
// didn't move, so a handle repaints only when its value changed.
function shownValues(
  state: State,
  locked: readonly boolean[],
  previous: Record<string, HandleValue>,
) {
  const { layout, ids, constraints, handles } = state;
  const sizes: Record<string, number> = {};
  const handleValues: Record<string, HandleValue> = {};
  ids.forEach((id, index) => {
    sizes[id] = layout[index] ?? 0;
  });
  const bounds =
    layout.length === constraints.length ? allHandleBounds(layout, constraints, locked) : [];
  for (const [key, index] of Object.entries(handles)) {
    const range = bounds[index];
    const before = previous[key];
    const panel = ids[index];
    if (!range || panel === undefined) {
      continue;
    }
    const value = {
      panel,
      now: layout[index] ?? 0,
      ...range,
      disabled: !!locked[index],
    };
    handleValues[key] = before && sameHandleValue(before, value) ? before : value;
  }
  return { sizes, handleValues };
}

// What the shown values are worked out from.
const shownKeys = ['layout', 'ids', 'constraints', 'handles'] as const;

type Drag = {
  handle: number;
  key: string;
  // Where the drag started. Each move is measured from here, so the result
  // never drifts, and a panel that snapped closed reopens on the way back.
  base: number[];
};

function resizableApiBody(context: PrimitiveContext<ResizableOptions, State>) {
  const { store, options } = context;
  const change = createChange(context);
  const commit = createCommit(context);
  // The pixels panels share, as last measured.
  let space = 0;
  let sizes: PanelProps[] = [];
  let drag: Drag | undefined;
  // Keys commit when they come up, so holding one commits once.
  let keys: { start: number[]; event?: KeyboardEvent } | undefined;
  // The size each panel had before it last collapsed, by id, for expanding.
  const expanded = new Map<string, number>();
  // The last layout a change asked for. A controlled group gets it back on its
  // next render, which can be after the interaction completes.
  let requested: number[] | undefined;

  // Finding panels and handles, measuring and pressing.
  const dom = resizableDom(context, () => api.internal);
  const refresh = dom.refresh;

  const current = () => requested ?? store.get().layout;
  const isDisabled = () => store.get().disabled || store.get().formDisabled;
  const panelDisabled = (index: number) => {
    const id = store.get().ids[index];
    return id !== undefined && !!sizes[index]?.disabled;
  };
  // Ours: a disabled panel stops the handles on either side of it.
  const besideDisabled = (index: number) => panelDisabled(index) || panelDisabled(index + 1);
  const handleDisabled = (key: string) => {
    const index = store.get().handles[key];
    return (
      isDisabled() ||
      !!dom.handleProps(key)?.disabled ||
      (index !== undefined && besideDisabled(index))
    );
  };
  // Which handles are disabled on their own, by index. Moves from the others
  // stop at them, so the panels past one keep their sizes.
  function locked() {
    const result: boolean[] = [];
    for (const [key, index] of Object.entries(store.get().handles)) {
      if (dom.handleProps(key)?.disabled) {
        result[index] = true;
      }
    }
    store.get().ids.forEach((_, index) => {
      if (index < store.get().ids.length - 1 && besideDisabled(index)) result[index] = true;
    });
    return result;
  }
  // An agent moves panels only across the handles a person can drag.
  const agentLocked = () => (currentCause() === 'agent' ? locked() : []);
  const vertical = () => store.get().orientation === 'vertical';
  const indexOf = (panel: string | number) =>
    typeof panel === 'number' ? panel : store.get().ids.indexOf(panel);

  // Remembers the size of every panel this change collapses.
  function remember(previous: readonly number[], next: readonly number[]) {
    const { ids, constraints } = store.get();
    next.forEach((size, index) => {
      const panel = constraints[index];
      const id = ids[index];
      if (
        !panel ||
        id === undefined ||
        !isCollapsed(panel, size) ||
        isCollapsed(panel, previous[index] ?? 0)
      ) {
        return;
      }
      const before =
        drag && !isCollapsed(panel, drag.base[index] ?? 0)
          ? (drag.base[index] ?? 0)
          : (previous[index] ?? 0);
      expanded.set(id, before);
    });
  }

  // Layout functions return a new array whenever anything moved, so a
  // different layout is ours to hand over.
  function request(next: readonly number[], reason: ResizableLayoutChangeReason, event?: Event) {
    const previous = current();
    if (sameLayout(next, previous)) {
      return false;
    }
    // A new change drops a completion still waiting for its owner.
    stopWaiting?.();
    // Set first: a handler that passes the layout straight back then finds it already applied.
    const before = requested;
    // The layout functions' arrays are typed readonly; the copy is the state's own.
    const layout = [...next];
    requested = layout;
    if (!change('layout', layout, { reason, event })) {
      requested = before;
      return false;
    }
    remember(previous, next);
    return true;
  }

  function complete(start: readonly number[], reason: ResizableLayoutChangeReason, event?: Event) {
    const layout = current();
    const asked = requested;
    // The interaction is over. A controlled group has the layout back by its next one.
    requested = undefined;
    if (options().layout === undefined) {
      return finish(start, layout, reason, event);
    }
    // A controlled group completes with what its owner passed back. React can
    // render the last move after the interaction ends, so until the owner has
    // passed back the last layout asked for, it waits for the owner's next
    // one. One that ignored the change completes and saves nothing.
    const applied = store.get().layout;
    if (!asked || sameLayout(applied, asked)) {
      return finish(start, applied, reason, event);
    }
    waitForOwner(() => finish(start, store.get().layout, reason, event));
  }

  // Calls back once the owner applies its next layout, or 100 ms without one,
  // so a change it ignored never completes with a later layout of its own.
  let stopWaiting: (() => void) | undefined;
  function waitForOwner(done: () => void) {
    stopWaiting?.();
    const before = store.get().layout;
    const answer = () => {
      stopWaiting?.();
      done();
    };
    const unsubscribe = store.subscribe(() => {
      if (store.get().layout !== before) {
        answer();
      }
    });
    const timer = setTimeout(answer, 100);
    stopWaiting = () => {
      unsubscribe();
      clearTimeout(timer);
      stopWaiting = undefined;
    };
  }

  function finish(
    start: readonly number[],
    layout: readonly number[],
    reason: ResizableLayoutChangeReason,
    event?: Event,
  ) {
    if (sameLayout(start, layout)) {
      return;
    }
    const { autoSaveId, storage } = options();
    if (autoSaveId !== undefined) {
      saveLayout(autoSaveId, store.get().ids, layout, storage);
    }
    commit('layout', layout.slice(), { reason, event });
  }

  function commitNow(next: readonly number[], reason: ResizableLayoutChangeReason, event?: Event) {
    const start = current();
    if (!request(next, reason, event)) {
      return false;
    }
    complete(start, reason, event);
    return true;
  }

  // Where a new set of panels starts: the controlled layout, the saved one,
  // the sizes panels that stay had, `defaultLayout`, or each panel's default.
  function startLayout(ids: string[], constraints: PanelConstraints[]) {
    const { layout, defaultLayout, autoSaveId, storage } = options();
    const previous = store.get();
    if (layout?.length === ids.length) {
      return layout;
    }
    const saved = autoSaveId === undefined ? undefined : loadLayout(autoSaveId, ids, storage);
    if (saved) {
      return fitLayout(saved, constraints);
    }
    if (previous.ids.length) {
      return carryLayout(previous, ids, constraints);
    }
    if (defaultLayout?.length === ids.length) {
      return fitLayout(defaultLayout, constraints);
    }
    return initialLayout(constraints);
  }

  // Panels joined, left or changed their sizes. Not a change: nobody moved anything.
  function setPanels(ids: string[], panelSizes: PanelProps[], measured = space) {
    sizes = panelSizes;
    if (measured > 0) {
      space = measured;
    }
    const units = dom.units();
    const constraints = panelSizes.map(panel => constraintsOf(panel, space, units));
    const state = store.get();
    const idsChanged =
      ids.length !== state.ids.length || ids.some((id, index) => id !== state.ids[index]);
    if (!idsChanged && sameConstraints(constraints, state.constraints)) {
      return;
    }
    // New bounds on the same panels move them like new space does, with the
    // `resize` reason. During a drag the drag's own moves fit them.
    if (!idsChanged) {
      store.set({ constraints });
      if (drag) {
        return;
      }
      request(fitLayout(current(), constraints), 'resize');
      // No interaction completes this one, so a controlled owner that ignores it leaves nothing asked.
      requested = undefined;
      return;
    }
    const layout = startLayout(ids, constraints);
    requested = undefined;
    store.set({ ids, constraints, layout });
  }

  // The pixels panels share changed. Panels sized in pixels keep their bounds,
  // which moves them, with the `resize` reason.
  function setSpace(next: number) {
    if (sameSize(next, space) || next <= 0) {
      return;
    }
    space = next;
    if (
      !sizes.some(
        panel =>
          isAbsolute(panel.minSize) || isAbsolute(panel.maxSize) || isAbsolute(panel.collapsedSize),
      )
    ) {
      return;
    }
    const units = dom.units();
    const constraints = sizes.map(panel => constraintsOf(panel, space, units));
    store.set({ constraints });
    if (!drag) {
      request(fitLayout(current(), constraints), 'resize');
    }
  }

  const handleIndex = (key: string) => {
    const index = store.get().handles[key];
    return index === undefined || index < 0 || index >= store.get().ids.length - 1 ? null : index;
  };

  // `handles` marks the disabled handles a move from a handle stops at. The
  // controller passes none.
  function collapsePanel(
    index: number,
    reason: ResizableLayoutChangeReason,
    event?: Event,
    handles: readonly boolean[] = [],
  ) {
    const { constraints } = store.get();
    const layout = current();
    const panel = constraints[index];
    if (!panel?.collapsible || isCollapsed(panel, layout[index] ?? 0)) {
      return false;
    }
    const next = resizePanel(layout, constraints, index, panel.collapsed, 1, handles);
    return isCollapsed(panel, next[index] ?? 0) && commitNow(next, reason, event);
  }

  function expandPanel(
    index: number,
    reason: ResizableLayoutChangeReason,
    event?: Event,
    handles: readonly boolean[] = [],
  ) {
    const { constraints, ids } = store.get();
    const layout = current();
    const panel = constraints[index];
    if (!panel || !isCollapsed(panel, layout[index] ?? 0)) {
      return false;
    }
    const target = Math.max(
      panel.min,
      expanded.get(ids[index] ?? '') ?? panel.initial ?? panel.min,
    );
    const next = resizePanel(layout, constraints, index, target, 1, handles);
    return !isCollapsed(panel, next[index] ?? 0) && commitNow(next, reason, event);
  }

  function toggle(handle: number, event?: KeyboardEvent | MouseEvent) {
    const target = toggleTarget(store.get().constraints, handle);
    if (target === null) {
      return;
    }
    const panel = at(store.get().constraints, target);
    if (isCollapsed(panel, current()[target] ?? 0)) {
      expandPanel(target, 'collapse', event, locked());
    } else {
      collapsePanel(target, 'collapse', event, locked());
    }
  }

  // Ours (react-resizable-panels): the first panel beside the handle with a
  // `defaultSize` goes back to it.
  function reset(handle: number, event: MouseEvent) {
    const { constraints } = store.get();
    for (const index of [handle, handle + 1]) {
      const initial = constraints[index]?.initial;
      if (initial === undefined) continue;
      commitNow(resizePanel(current(), constraints, index, initial, 1, locked()), 'drag', event);
      return;
    }
  }

  // Once it applies, the layout a change asked for is the owner's to keep.
  let applied: number[] | undefined;
  store.subscribe(() => {
    const { layout } = options();
    if (!layout || store.get().layout !== layout || applied === layout) {
      return;
    }
    applied = layout;
    requested = undefined;
  });

  // What panels and handles show, once per change to what it's worked out from.
  let shown:
    | {
        from: State;
        values: {
          sizes: Record<string, number>;
          handleValues: Record<string, HandleValue>;
        };
      }
    | undefined;
  // A handle's `disabled` prop changes without a change of state, so `relock` drops the cache.
  function shownNow() {
    const state = store.get();
    const from = shown?.from;
    if (shown && from && shownKeys.every(key => state[key] === from[key])) {
      return shown.values;
    }
    const values = shownValues(state, locked(), shown?.values.handleValues ?? {});
    shown = { from: state, values };
    return values;
  }

  const api = {
    /** Each panel's size in percent, in order. */
    getLayout: () => current().slice(),
    /** Ours: the panels' ids, in the order `getLayout` lists their sizes. */
    getIds: () => store.get().ids.slice(),
    /** Sets every panel's size at once, in percent. It's fitted to the panels' bounds and adds up to 100. Returns whether anything changed. */
    setLayout(layout: number[], { reason = 'imperative', event }: ResizableChangeOptions = {}) {
      refresh();
      const { constraints } = store.get();
      if (layout.length !== constraints.length) {
        return false;
      }
      const next = fitLayout(layout, constraints);
      const handles = agentLocked();
      let at = 0;
      let was = 0;
      for (let index = 0; index < next.length - 1; index++) {
        at += next[index] ?? 0;
        was += current()[index] ?? 0;
        if (handles[index] && !sameSize(at, was)) {
          return false;
        }
      }
      return commitNow(next, reason, event);
    },
    /** Collapses a collapsible panel, by its id or its index. Returns whether it collapsed. */
    collapse: (
      panel: string | number,
      { reason = 'imperative', event }: ResizableChangeOptions = {},
    ) => collapsePanel(indexOf(panel), reason, event, agentLocked()),
    /** Expands a collapsed panel to the size it had before it collapsed, or its minimum. Returns whether it expanded. */
    expand: (
      panel: string | number,
      { reason = 'imperative', event }: ResizableChangeOptions = {},
    ) => expandPanel(indexOf(panel), reason, event, agentLocked()),
    /** Resizes one panel, by its id or its index, like `resize("sidebar", "240px")`. Its neighbours give or take the difference. */
    resize(
      panel: string | number,
      size: ResizableSize,
      { reason = 'imperative', event }: ResizableChangeOptions = {},
    ) {
      refresh();
      const index = indexOf(panel);
      const target = toPercent(size, space, dom.units());
      if (index < 0 || index >= current().length || target === undefined) {
        return false;
      }
      return commitNow(
        resizePanel(current(), store.get().constraints, index, target),
        reason,
        event,
      );
    },
    /** Whether a panel is collapsed. */
    isCollapsed(panel: string | number) {
      const index = indexOf(panel);
      const constraints = store.get().constraints[index];
      return !!constraints && isCollapsed(constraints, current()[index] ?? 0);
    },
    /** Ours: a panel's size in pixels, as the group last measured the space panels share. */
    getPixelSize(panel: string | number) {
      return ((current()[indexOf(panel)] ?? 0) / 100) * space;
    },
    /** For the parts: not part of a controller. @internal */
    internal: {
      setPanels,
      setSpace,
      // Which panel each handle follows, by handle key, read from the document.
      setHandles(handles: Record<string, number>) {
        if (!sameRecord(handles, store.get().handles)) {
          store.set({ handles });
        }
      },
      // A handle's `disabled` prop changed, so what the handles show is
      // worked out again.
      relock: () => {
        shown = undefined;
        store.set({ handles: { ...store.get().handles } });
      },
      handleIndex,
      handleDisabled,
      vertical,
      // A drag from a pointer. Deltas are percent of the space panels share,
      // from where the drag started.
      startDrag(handle: number, key: string) {
        if (isDisabled() || drag) {
          return false;
        }
        refresh();
        const base = current().slice();
        drag = { handle, key, base };
        store.set({ dragging: key });
        return true;
      },
      dragBy(delta: number, event?: PointerEvent) {
        if (!drag) {
          return;
        }
        request(
          resizeAt(drag.base, store.get().constraints, drag.handle, delta, 0.5, locked()),
          'drag',
          event,
        );
      },
      // `restore` puts back the layout from before the drag, like on Escape.
      endDrag(event?: PointerEvent, restore = false) {
        const ended = drag;
        if (!ended) {
          return;
        }
        drag = undefined;
        store.set({ dragging: null });
        // Bounds or space that changed since the last move fit as part of the
        // drag, once it's over, so this write can't end it a second time.
        request(
          fitLayout(restore ? ended.base : current(), store.get().constraints),
          'drag',
          event,
        );
        complete(ended.base, 'drag', event);
      },
      keydown(event: KeyboardEvent, key: string, el: HTMLElement) {
        // Ours (react-resizable-panels): F6 and Shift+F6 move to the group's next or previous handle.
        if (event.key === 'F6') {
          const list = dom.handleElements();
          const at = list.indexOf(el);
          if (at === -1) return;
          event.preventDefault();
          const next = event.shiftKey
            ? (at - 1 + list.length) % list.length
            : (at + 1) % list.length;
          list[next]?.focus({ preventScroll: true });
          return;
        }
        const handle = handleIndex(key);
        if (handle === null || handleDisabled(key)) {
          return;
        }
        // Alt, Control and Meta with an arrow belong to the browser and the
        // system, like Alt+ArrowLeft going back. Only Shift changes the step.
        if (event.altKey || event.ctrlKey || event.metaKey) {
          return;
        }
        if (event.key === 'Enter') {
          event.preventDefault();
          refresh();
          return toggle(handle, event);
        }
        const { constraints, step, largeStep } = store.get();
        const layout = current();
        const delta =
          event.key === 'Home'
            ? homeDelta(layout, constraints, handle)
            : event.key === 'End'
              ? endDelta(layout, constraints, handle)
              : keyDelta(event.key, {
                  vertical: vertical(),
                  rtl: isRTL(el),
                  step,
                  largeStep,
                  shiftKey: event.shiftKey,
                });
        if (delta === null) {
          return;
        }
        event.preventDefault();
        if (!keys) {
          refresh();
        }
        keys ??= { start: current().slice() };
        keys.event = event;
        request(
          resizeAt(current(), store.get().constraints, handle, delta, 1, locked()),
          'step-key',
          event,
        );
      },
      // The key came up, or focus left while it was down, so its keyup goes
      // elsewhere and the last keydown stands for it.
      commitKeys(event?: KeyboardEvent) {
        if (!keys) {
          return;
        }
        const { start, event: last } = keys;
        keys = undefined;
        complete(start, 'step-key', event ?? last);
      },
      // A double-click: collapse or expand (UI SDK), or ours, back to the `defaultSize`.
      doubleClick(key: string, event: MouseEvent) {
        const handle = handleIndex(key);
        const mode = options().doubleClick ?? 'collapse';
        if (handle === null || handleDisabled(key) || mode === false) {
          return;
        }
        refresh();
        if (mode === 'reset') reset(handle, event);
        else toggle(handle, event);
      },
      // What a handle's separator says. The same object until it changes.
      handleValue: (key: string) => shownNow().handleValues[key] ?? null,
      // A panel's size in percent, and whether it's collapsed; null before the group lays it out.
      panelValue(key: string) {
        const state = store.get();
        const index = state.ids.indexOf(key);
        if (index === -1 || index >= state.layout.length) return null;
        const size = shownNow().sizes[key] ?? 0;
        const constraints = state.constraints[index];
        return { size, collapsed: !!constraints && isCollapsed(constraints, size) };
      },
      panelElement: dom.panelElement,
      ...dom.bindings,
    },
  };
  // Disabling mid-drag ends the drag.
  store.subscribe(() => {
    if (!drag || !isDisabled()) {
      return;
    }
    dom.stopAll();
    api.internal.endDrag();
  });
  context.onConnect(() => () => {
    dom.stopAll();
    stopWaiting?.();
  });

  return api;
}

/**
 * `resizable`'s api, which its slots and controller call. Adapters expose it as `api`.
 * @stable
 */
export interface ResizableApi extends ReturnType<typeof resizableApiBody> {}

/** @internal */
export const resizableApi: (...args: Parameters<typeof resizableApiBody>) => ResizableApi =
  resizableApiBody;
