// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The DOM side of a resizable group: finding its panels and handles in the
// document, measuring the space they share, pointer presses and the cursor.
// Ours: our kernel has no part registry by key, so the group keeps its own
// (`Entry`), and a part's new props arrive through its slot's `update`, not
// `onProps`. `em`, `vw` and `vh` are measured with the space.
import { bindDrag } from '../../behaviors/drag-and-drop/drag';
import { documentOrder, isAfter } from '../../kernel/order';
import type { PrimitiveContext } from '../../kernel/types';
import type { State } from './resizableApi';
import {
  type HandleTarget,
  refreshCursor,
  registerHandle,
  releaseHandle,
} from './resizableHandles';
import type { PanelSizes, SizeUnits } from './resizableLayout';
import type { ResizableHandleProps, ResizableOptions } from './resizablePrimitive';

/** A bound panel or handle: its element, its key and its latest props. */
type Entry<P = Record<string, unknown>> = { el: HTMLElement; key: string; readonly props: P };

/** What the group reads of a panel's props: its sizes, and ours, whether it's disabled. */
type PanelProps = PanelSizes & { disabled?: boolean };

// What the DOM side needs from the group, read lazily, since the group's api
// is built after this.
type Group = {
  setPanels: (ids: string[], sizes: PanelProps[], space: number) => void;
  setHandles: (handles: Record<string, number>) => void;
  relock: () => void;
  setSpace: (space: number) => void;
  handleIndex: (key: string) => number | null;
  handleDisabled: (key: string) => boolean;
  vertical: () => boolean;
  startDrag: (handle: number, key: string) => boolean;
  dragBy: (delta: number, event?: PointerEvent) => void;
  endDrag: (event?: PointerEvent, restore?: boolean) => void;
  handleValue: (key: string) => { now: number; min: number; max: number } | null;
};

const sizeProps = ['defaultSize', 'minSize', 'maxSize', 'collapsible', 'collapsedSize'] as const;

/** Whether `el` lays out right to left. */
export const isRTL = (el: Element): boolean =>
  !!el.ownerDocument &&
  (el.ownerDocument.defaultView ?? window).getComputedStyle(el).direction === 'rtl';

function resizableDom(context: PrimitiveContext<ResizableOptions, State>, group: () => Group) {
  const { store } = context;
  // The pixels panels share, as last measured.
  let space = 0;
  let root: HTMLElement | undefined;
  const panels = new Map<HTMLElement, Entry<PanelProps>>();
  const handles = new Map<HTMLElement, Entry<ResizableHandleProps>>();
  const inOrder = <P>(entries: Map<HTMLElement, Entry<P>>) =>
    [...entries.values()]
      .filter(entry => entry.el.isConnected)
      .sort((a, b) => documentOrder(a.el, b.el));
  const propsOf = <P>(entries: Map<HTMLElement, Entry<P>>, key: string) => {
    for (const entry of entries.values()) if (entry.key === key) return entry.props;
    return undefined;
  };

  // The sum of the panels' sizes along the axis, whatever handles and gaps take.
  function spaceOf() {
    const axis = group().vertical() ? 'height' : 'width';
    let total = 0;
    for (const { el } of panels.values()) {
      total += el.getBoundingClientRect()[axis];
    }
    return total;
  }

  // Ours: what `em`, `vw` and `vh` are in pixels, for the group as it is now.
  function units(): Partial<SizeUnits> {
    if (typeof document === 'undefined') return {};
    const view = root?.ownerDocument.defaultView ?? window;
    const fontSize = (el: Element) => parseFloat(view.getComputedStyle(el).fontSize) || 16;
    const rem = fontSize(document.documentElement);
    return {
      rem,
      em: root ? fontSize(root) : rem,
      vw: view.innerWidth / 100,
      vh: view.innerHeight / 100,
    };
  }

  function measure() {
    space = spaceOf();
    group().setSpace(space);
  }

  // New bounds and new space are fitted together, so a pixel bound the same
  // render changed never moves a panel by its old value.
  function readPanels() {
    const list = inOrder(panels);
    space = spaceOf();
    group().setPanels(
      list.map(panel => panel.key),
      list.map(panel => panel.props ?? {}),
      space,
    );
    return list;
  }

  // Panels' current props, like a new `minSize`, read again before every
  // interaction. The panels are in the order the last reconcile found, so
  // nothing is sorted.
  function refresh() {
    if (!panels.size) {
      return;
    }
    const { ids } = store.get();
    group().setPanels(
      ids,
      ids.map(id => propsOf(panels, id) ?? {}),
      space,
    );
  }

  // Panels and handles in document order, a microtask after any of them
  // binds, so one commit reconciles once.
  function reconcile() {
    const list = readPanels();
    // Both lists are in document order, so one pass pairs each handle with
    // the last panel before it.
    const found: Record<string, number> = {};
    let before = -1;
    for (const { el, key } of inOrder(handles)) {
      for (let next = list[before + 1]; next && isAfter(next.el, el); next = list[before + 1]) {
        before++;
      }
      found[key] = before;
    }
    group().setHandles(found);
  }

  let scheduled = false;
  function schedule() {
    if (scheduled) {
      return;
    }
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      reconcile();
    });
  }

  // A press from the page's handle hit areas. The space is measured once, so
  // moves never read layout.
  function press(event: PointerEvent, key: string, el: HTMLElement, release: () => void) {
    const handle = group().handleIndex(key);
    if (handle === null) {
      return;
    }
    measure();
    if (!space || !group().startDrag(handle, key)) {
      return release();
    }
    const rtl = isRTL(root ?? el);
    const vertical = group().vertical();
    const origin = vertical ? event.clientY : event.clientX;
    const stop = bindDrag(el, event, {
      cancelOnEscape: true,
      onMove: sample => {
        const moved = (vertical ? sample.y : sample.x) - origin;
        group().dragBy(((rtl && !vertical ? -moved : moved) / space) * 100, sample.event);
        refreshCursor(el.ownerDocument);
      },
      onEnd: (end, canceled) => {
        drags.delete(key);
        // Escape cancels with the last move. The browser taking the pointer keeps the layout.
        group().endDrag(end, canceled && end.type !== 'pointercancel');
        release();
      },
    });
    drags.set(key, () => {
      stop();
      release();
    });
  }
  // Each handle's running drag, so a handle leaving the page ends its own.
  const drags = new Map<string, () => void>();

  // The axis, or at a limit the one way the handle can go.
  function cursor(key: string, el: HTMLElement) {
    const value = group().handleValue(key);
    const vertical = group().vertical();
    const both = vertical ? 'ns-resize' : 'ew-resize';
    if (!value) {
      return both;
    }
    const atMin = value.now <= value.min + 1e-6;
    const atMax = value.now >= value.max - 1e-6;
    if (atMin === atMax) {
      return both;
    }
    if (vertical) {
      return atMin ? 's-resize' : 'n-resize';
    }
    return atMin !== isRTL(el) ? 'e-resize' : 'w-resize';
  }

  // The props each part had when its group last read them, so an `update`
  // that keeps them reads nothing.
  const lastSizes = new WeakMap<HTMLElement, PanelProps>();
  const lastDisabled = new WeakMap<HTMLElement, boolean>();

  const bindings = {
    bindRoot(el: HTMLElement) {
      root = el;
      schedule();
      if (typeof ResizeObserver === 'undefined') {
        return () => {
          if (root === el) root = undefined;
        };
      }
      // Resizing panels inside the observer's callback would resize nested
      // groups in the same frame, which browsers report as a loop error.
      const view = el.ownerDocument.defaultView ?? window;
      let frame = 0;
      const observer = new ResizeObserver(() => {
        frame ||= view.requestAnimationFrame(() => {
          frame = 0;
          measure();
        });
      });
      observer.observe(el);
      return () => {
        observer.disconnect();
        view.cancelAnimationFrame(frame);
        if (root === el) root = undefined;
      };
    },
    bindPanel(entry: Entry<PanelProps>) {
      panels.set(entry.el, entry);
      lastSizes.set(entry.el, { ...entry.props });
      schedule();
      return () => {
        panels.delete(entry.el);
        schedule();
      };
    },
    // New size props, like a larger `minSize`, apply as the panel renders them.
    updatePanel(el: HTMLElement) {
      const entry = panels.get(el);
      if (!entry) return;
      const sizes: PanelProps = lastSizes.get(el) ?? {};
      const next = entry.props;
      if (
        sizeProps.every(name => next[name] === sizes[name]) &&
        !next.disabled === !sizes.disabled
      ) {
        return;
      }
      lastSizes.set(el, { ...next });
      // Ours: a panel's `disabled` locks the handles beside it.
      if (!next.disabled !== !sizes.disabled) {
        refresh();
        group().relock();
      }
      schedule();
    },
    bindHandle(entry: Entry<ResizableHandleProps>) {
      const { el, key } = entry;
      handles.set(el, entry);
      schedule();
      const target: HandleTarget = {
        el,
        root: () => root,
        axis: () =>
          group().handleDisabled(key) || group().handleIndex(key) === null
            ? null
            : group().vertical()
              ? 'y'
              : 'x',
        cursor: () => cursor(key, el),
        start: event => press(event, key, el, () => releaseHandle(target)),
        hover: hovered => {
          if (hovered) {
            store.set({ hovering: key });
          } else if (store.get().hovering === key) {
            store.set({ hovering: null });
          }
        },
      };
      const unregister = registerHandle(target);
      lastDisabled.set(el, !!entry.props.disabled);
      return () => {
        handles.delete(el);
        unregister();
        const stop = drags.get(key);
        drags.delete(key);
        if (stop && store.get().dragging === key) {
          stop();
          group().endDrag();
        }
        schedule();
      };
    },
    updateHandle(el: HTMLElement) {
      const entry = handles.get(el);
      if (!entry) return;
      const disabled = !!entry.props.disabled;
      if (disabled !== lastDisabled.get(el)) {
        lastDisabled.set(el, disabled);
        group().relock();
      }
      const stop = drags.get(entry.key);
      if (!stop || !disabled) {
        return;
      }
      drags.delete(entry.key);
      stop();
      group().endDrag();
    },
  };

  // Stops the pointer tracking of a drag that ends some other way, like the
  // group being disabled or leaving the page.
  const stopAll = () => {
    for (const stop of drags.values()) {
      stop();
    }
    drags.clear();
  };

  return {
    refresh,
    bindings,
    stopAll,
    units,
    root: () => root,
    handleProps: (key: string) => propsOf(handles, key),
    // Ours: the handles in document order, for F6.
    handleElements: () => inOrder(handles).map(entry => entry.el),
    panelElement: (key: string) => {
      for (const entry of panels.values()) if (entry.key === key) return entry.el;
      return undefined;
    },
  };
}

export { type Entry, type PanelProps, resizableDom };
