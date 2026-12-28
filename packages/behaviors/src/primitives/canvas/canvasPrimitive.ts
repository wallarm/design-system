// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// A node editor: nodes on a canvas that pans and zooms, selected by a click, Shift or a lasso,
// moved by a drag or Alt with the arrows (the selection together), and wired port to port by a drag
// or with C, the arrows and Enter. It composes the canvas behaviors the way UI SDK's
// `examples/experiments/react/canvas.tsx` does. Everything that moves while a pointer drags (the
// world transform, the dragged nodes, the edges, the lasso, the loose wire) paints from the store in
// a slot's `bind`, so a gesture renders nothing; UI SDK lists those keys in `live`.
import {
  type ConnectDraft,
  type ConnectReason,
  connectMessage,
  createConnect,
} from '../../behaviors/canvas/connect';
import {
  createViewport,
  type Viewport,
  type ViewportReason,
} from '../../behaviors/canvas/viewport';
import { createRovingFocus } from '../../behaviors/focus-and-keys/rovingFocus';
import { spatialMove } from '../../behaviors/focus-and-keys/spatial';
import { paintStyle } from '../../behaviors/motion/paintStyle';
import {
  createMove,
  type MoveDraft,
  type MovePoint,
  type MoveReason,
} from '../../behaviors/moving-and-resizing/move';
import { createLasso, type LassoDraft } from '../../behaviors/selection/lasso';
import { toggledKeys } from '../../collections/listboxRange';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails, Store } from '../../kernel/types';
import { edgePath } from './edgePath';

/**
 * An edge from an output port (`node:out`) to an input port (`node:in`).
 * @stable
 */
export type CanvasEdgeData = { id: string; from: string; to: string };

/**
 * A node: its key, the name screen readers hear, and which ports it has.
 * @stable
 */
export type CanvasNodeData = { id: string; label: string; inputs: boolean; outputs: boolean };

/** @stable */
export type CanvasEdgesReason = ConnectReason | 'remove-press' | 'imperative';
/** @stable */
export type CanvasSelectionReason = 'item-press' | 'escape-key' | 'lasso' | 'imperative';

/** @experimental */
export interface CanvasOptions {
  /** The nodes to draw, each with its key, label and ports. */
  nodes: CanvasNodeData[];
  /** Node positions by key; pass it with `onPositionsChange` to control them. */
  positions?: Record<string, MovePoint>;
  /** Node positions at first, uncontrolled. */
  defaultPositions?: Record<string, MovePoint>;
  /** Called before nodes move (a drag drop or a move key); `details.cancel()` keeps them. */
  onPositionsChange?: (
    positions: Record<string, MovePoint>,
    details: ChangeDetails<MoveReason>,
  ) => void;
  /** The connections between ports; pass it with `onEdgesChange` to control them. */
  edges?: CanvasEdgeData[];
  /** The connections at first, uncontrolled. */
  defaultEdges?: CanvasEdgeData[];
  /** Called before a connection is made or removed; `details.cancel()` keeps the edges. */
  onEdgesChange?: (edges: CanvasEdgeData[], details: ChangeDetails<CanvasEdgesReason>) => void;
  /** The selected node keys. */
  selection?: string[];
  /** The selected node keys at first, uncontrolled. */
  defaultSelection?: string[];
  /** Called before the selection changes; `details.cancel()` keeps it. */
  onSelectionChange?: (selection: string[], details: ChangeDetails<CanvasSelectionReason>) => void;
  /** The viewport. With neither this nor `defaultViewport`, every node is fitted a frame after mounting. */
  viewport?: Viewport;
  /** The viewport at first, uncontrolled. */
  defaultViewport?: Viewport;
  /** Called before the viewport pans or zooms; `details.cancel()` keeps it. */
  onViewportChange?: (viewport: Viewport, details: ChangeDetails<ViewportReason>) => void;
  /** Defaults to 140 × 48. */
  nodeSize?: { width: number; height: number };
}

/** @experimental */
export interface CanvasState {
  positions: Record<string, MovePoint>;
  edges: CanvasEdgeData[];
  selection: string[];
  focused: string | null;
  moving: MoveDraft | null;
  lasso: LassoDraft | null;
  viewport: Viewport;
  connecting: ConnectDraft | null;
}

const defaultSize = { width: 140, height: 48 };
const home: Viewport = { x: 0, y: 0, zoom: 1 };
const nodeOf = (port: string) => port.split(':')[0] ?? port;
const sideOf = (port: string) => (port.endsWith(':out') ? 'right' : 'left');

function portPoint(state: CanvasState, port: string, size: { width: number; height: number }) {
  const node = nodeOf(port);
  const at = state.positions[node] ?? { x: 0, y: 0 };
  const drag = state.moving?.keys.includes(node) ? state.moving : null;
  return {
    x: at.x + (drag?.dx ?? 0) + (sideOf(port) === 'right' ? size.width : 0),
    y: at.y + (drag?.dy ?? 0) + size.height / 2,
    side: sideOf(port),
  } as const;
}

/** Paints `paint` now and on each store change; the cleanup unsubscribes, then runs `clear`. */
function follow(store: Store<CanvasState>, paint: () => void, clear: () => void) {
  paint();
  const unsubscribe = store.subscribe(paint);
  return () => {
    unsubscribe();
    clear();
  };
}

/** Runs every cleanup, last first. */
const all =
  (...cleanups: (() => void)[]) =>
  () => {
    for (const cleanup of [...cleanups].reverse()) cleanup();
  };

/**
 * Canvas (a node editor): nodes moved by pointer or arrow keys on a world that pans and zooms,
 * wired port to port, and selected by a press or a lasso.
 * @experimental
 */
export const canvas = definePrimitive({
  name: 'canvas',
  options: {
    nodes: 'value',
    nodeSize: 'value',
    positions: 'value',
    edges: 'value',
    selection: 'list',
    viewport: 'value',
  },
  state: (options: CanvasOptions): CanvasState => ({
    positions: options.positions ?? options.defaultPositions ?? {},
    edges: options.edges ?? options.defaultEdges ?? [],
    selection: options.selection ?? options.defaultSelection ?? [],
    focused: null,
    moving: null,
    lasso: null,
    viewport: options.viewport ?? options.defaultViewport ?? home,
    connecting: null,
  }),
  controlled: ['positions', 'edges', 'selection', 'viewport'],
  api: context => {
    const { store, options } = context;
    const change = createChange(context);
    const node = (key: string) => options().nodes.find(n => n.id === key);
    const size = () => options().nodeSize ?? defaultSize;
    const selection = () => store.get().selection;
    // UI SDK reads the surface with `context.element('root')`; our kernel has none, so the root's
    // `bind` holds it.
    let surface: HTMLElement | null = null;
    const viewport = createViewport<CanvasState>(context, {
      key: 'viewport',
      surface: () => surface,
      set: (value, details) => change('viewport', value, details),
    });
    const roving = createRovingFocus(context, { key: 'focused', move: spatialMove() });
    // UI SDK's `createSelection` `toggle` and `choose`.
    const toggle = (key: string, event: Event) =>
      change('selection', toggledKeys(selection(), key), { reason: 'item-press', event });
    const choose = (key: string, event: Event) =>
      change('selection', [key], { reason: 'item-press', event });
    const move = createMove<CanvasState>(context, {
      key: 'positions',
      draft: 'moving',
      set: (value, details) => change('positions', value, details),
      group: key => (selection().includes(key) ? selection() : [key]),
      step: () => 8,
      scale: () => viewport.get().zoom,
      label: key => node(key)?.label,
    });
    const lasso = createLasso<CanvasState>(context, {
      draft: 'lasso',
      selected: selection,
      set: (keys, details) => change('selection', keys, details),
    });
    const connected = (a: string, b: string) =>
      store.get().edges.find(e => (e.from === a && e.to === b) || (e.from === b && e.to === a));
    // UI SDK sends every add and remove as `imperative`, even a connection's; ours passes the
    // connection's reason (`drag`, `connect-key`), which its reason type promised (not copied).
    type EdgeDetails = { reason: CanvasEdgesReason; event?: Event };
    const removeEdge = (id: string, details: EdgeDetails = { reason: 'imperative' }) =>
      change(
        'edges',
        store.get().edges.filter(e => e.id !== id),
        details,
      );
    const addEdge = (from: string, to: string, details: EdgeDetails = { reason: 'imperative' }) =>
      !connected(from, to) &&
      change('edges', [...store.get().edges, { id: `${from}->${to}`, from, to }], details);
    // Whether the connection just made took a pair away: UI SDK announces "Connected …" for it
    // too, which tells a screen reader the opposite of what happened (not copied).
    let disconnected = false;
    const connect = createConnect<CanvasState>(context, {
      draft: 'connecting',
      canConnect: (from, to) => nodeOf(from) !== nodeOf(to) && sideOf(from) !== sideOf(to),
      point: viewport.toCanvas,
      label: port =>
        `${node(nodeOf(port))?.label} ${sideOf(port) === 'right' ? 'output' : 'input'}`,
      connect: (a, b, details) => {
        const [from, to] = sideOf(a) === 'right' ? [a, b] : [b, a];
        const existing = connected(from, to);
        disconnected = !!existing;
        if (existing) return details.reason === 'connect-key' && removeEdge(existing.id, details);
        return addEdge(from, to, details);
      },
      message: (message, label) =>
        message.type === 'connect' && disconnected
          ? `Disconnected ${label(message.from)} from ${label(message.to)}.`
          : connectMessage(message, label),
    });

    const api = {
      roving,
      move,
      lasso,
      viewport,
      connect,
      size,
      portPoint: (state: CanvasState, port: string) => portPoint(state, port, size()),
      addEdge,
      removeEdge,
      setPositions(positions: Record<string, MovePoint>) {
        return change(
          'positions',
          { ...store.get().positions, ...positions },
          { reason: 'imperative' },
        );
      },
      select(keys: string[]) {
        return change('selection', keys, { reason: 'imperative' });
      },
      setViewport(value: Viewport) {
        return viewport.setViewport(value);
      },
      /** Fits every node; `details` names the user action (`imperative` for an api call). */
      showAll(details: { reason: ViewportReason; event?: Event } = { reason: 'imperative' }) {
        const points = Object.values(store.get().positions);
        if (!points.length) return false;
        const { width, height } = size();
        return viewport.fit(
          {
            left: Math.min(...points.map(p => p.x)),
            top: Math.min(...points.map(p => p.y)),
            right: Math.max(...points.map(p => p.x + width)),
            bottom: Math.max(...points.map(p => p.y + height)),
          },
          undefined,
          details,
        );
      },
      nodeKeydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        if (connect.keydown(event) || move.keydown(event, key)) return;
        const at = el.getBoundingClientRect();
        if (viewport.keydown(event, { x: at.left + at.width / 2, y: at.top + at.height / 2 })) {
          return;
        }
        // UI SDK reads `1` and `c` with any modifier, so ⌘C on a node starts a connection (not copied).
        const plain = !event.ctrlKey && !event.metaKey && !event.altKey;
        if (event.key === '1' && plain) {
          api.showAll({ reason: 'zoom-key', event });
        } else if (event.key === 'c' && plain) {
          const data = node(key);
          if (data) connect.start(data.outputs ? `${key}:out` : `${key}:in`);
        } else if (event.key === 'Delete' || event.key === 'Backspace') {
          event.preventDefault();
          const edges = store.get().edges;
          const kept = edges.filter(e => nodeOf(e.from) !== key && nodeOf(e.to) !== key);
          if (kept.length !== edges.length) {
            change('edges', kept, { reason: 'remove-press', event });
          }
        } else if (event.key === ' ') {
          event.preventDefault();
          toggle(key, event);
        } else if (event.key === 'Escape' && selection().length) {
          change('selection', [], { reason: 'escape-key', event });
        } else {
          roving.keydown(event);
        }
      },
      nodePointerdown(event: PointerEvent, el: HTMLElement, key: string) {
        if (event.button !== 0) return;
        event.stopPropagation();
        if (event.shiftKey || event.metaKey || event.ctrlKey) toggle(key, event);
        else if (!selection().includes(key)) choose(key, event);
        move.pointerdown(event, key, el);
      },
      rootPointerdown(event: PointerEvent, el: HTMLElement) {
        const { target } = event;
        if (
          target !== el &&
          !(target instanceof Element && target.hasAttribute('data-canvas-empty'))
        ) {
          return;
        }
        if (event.shiftKey) return lasso.pointerdown(event, el);
        if (selection().length) change('selection', [], { reason: 'item-press', event });
        viewport.pointerdown(event);
      },
      /** The surface: holds it for the viewport, takes the wheel (non-passive, so Ctrl+wheel doesn't zoom the page), paints its live state and fits on mount. */
      bindRoot(el: HTMLElement) {
        surface = el;
        const wheel = (event: WheelEvent) => viewport.wheel(event);
        el.addEventListener('wheel', wheel, { passive: false });
        const { viewport: given, defaultViewport } = options();
        // The component's own fit, with no user event: it stays `imperative` (R222).
        const frame = given || defaultViewport ? 0 : requestAnimationFrame(() => api.showAll());
        return all(
          () => {
            surface = null;
            el.removeEventListener('wheel', wheel);
            cancelAnimationFrame(frame);
          },
          paintStyle(
            el,
            () =>
              `position:relative;overflow:hidden;touch-action:none;user-select:none;--canvas-zoom:${viewport.get().zoom}`,
            store.subscribe,
          ),
          follow(
            store,
            () => el.toggleAttribute('data-connecting', !!store.get().connecting),
            () => el.removeAttribute('data-connecting'),
          ),
        );
      },
      /** A node: joins the roving focus and the lasso, and paints its box and its drag. */
      bindNode(el: HTMLElement, key: string) {
        return all(
          roving.register(key, el, { disabled: false }),
          paintStyle(
            el,
            () => {
              const at = store.get().positions[key] ?? { x: 0, y: 0 };
              const { width, height } = size();
              return `position:absolute;left:${at.x}px;top:${at.y}px;width:${width}px;height:${height}px`;
            },
            store.subscribe,
          ),
          move.bindStyle(el, key),
          follow(
            store,
            () => el.toggleAttribute('data-dragging', move.dragging(store.get(), key)),
            () => el.removeAttribute('data-dragging'),
          ),
          lasso.bindItem(el, key),
        );
      },
      /** An edge's `d`, following the nodes while they're dragged. */
      bindEdge(el: Element, id: string) {
        return follow(
          store,
          () => {
            const state = store.get();
            const edge = state.edges.find(e => e.id === id);
            const d = edge
              ? edgePath(api.portPoint(state, edge.from), api.portPoint(state, edge.to)).d
              : '';
            if (el.getAttribute('d') !== d) el.setAttribute('d', d);
          },
          () => el.removeAttribute('d'),
        );
      },
      /** An unlink button, at its edge's midpoint. */
      bindUnlink(el: HTMLElement, id: string) {
        return paintStyle(
          el,
          () => {
            const state = store.get();
            const edge = state.edges.find(e => e.id === id);
            const base = 'position:absolute;translate:-50% -50%';
            if (!edge) return base;
            const { mid } = edgePath(
              api.portPoint(state, edge.from),
              api.portPoint(state, edge.to),
            );
            return `${base};left:${mid.x}px;top:${mid.y}px`;
          },
          store.subscribe,
        );
      },
      /** The loose wire: its `d`, and `data-snapped` once it lands on a port. */
      bindWire(el: Element) {
        return all(
          connect.bindDraft(el, (draft, state) => {
            const from = api.portPoint(state, draft.from);
            const to = {
              x: draft.x,
              y: draft.y,
              side: from.side === 'right' ? 'left' : 'right',
            } as const;
            return edgePath(from, to).d;
          }),
          follow(
            store,
            () => el.toggleAttribute('data-snapped', !!store.get().connecting?.to),
            () => el.removeAttribute('data-snapped'),
          ),
        );
      },
    };
    return api;
  },
  agent: {
    actions: {
      setViewport: (api, viewport: Viewport) => api.setViewport(viewport),
      select: (api, keys: string[]) => api.select(keys),
    },
  },
  slots: {
    root: {
      on: { pointerdown: (event, { el, api }) => api.rootPointerdown(event, el) },
      bind: (el, { api }) => api.bindRoot(el),
    },
    world: {
      role: 'listbox',
      attrs: (_state, { id }) => ({
        'aria-label': 'Nodes',
        'aria-multiselectable': 'true',
        'aria-roledescription': 'canvas',
        'aria-describedby': id('instructions'),
        'data-canvas-empty': '',
      }),
      bind: (el, { api }) =>
        all(
          paintStyle(el, () => 'position:absolute;left:0;top:0;width:1px;height:1px'),
          api.viewport.bindStyle(el),
        ),
    },
    node: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { api, props }) => {
        const key = props.value;
        const links = state.edges
          .filter(e => nodeOf(e.from) === key || nodeOf(e.to) === key)
          .map(e => (nodeOf(e.from) === key ? `to ${nodeOf(e.to)}` : `from ${nodeOf(e.from)}`));
        const selected = state.selection.includes(key);
        return {
          'aria-roledescription': 'node',
          'aria-selected': String(selected),
          'aria-description': links.length ? `Connected ${links.join(', ')}.` : 'Not connected.',
          tabIndex: api.roving.tabIndex(state.focused, key),
          'data-selected': selected ? '' : undefined,
        };
      },
      on: {
        keydown: (event, { el, api, props }) => api.nodeKeydown(event, el, props.value),
        pointerdown: (event, { el, api, props }) => api.nodePointerdown(event, el, props.value),
        focus: (_event, { api, store, props }) => {
          const at = store.get().positions[props.value];
          if (!at) return;
          const { width, height } = api.size();
          api.viewport.reveal({
            left: at.x,
            top: at.y,
            right: at.x + width,
            bottom: at.y + height,
          });
        },
      },
      bind: (el, { api, props }) => api.bindNode(el, props.value),
    },
    port: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (_state, { props }) => ({ 'aria-hidden': 'true', 'data-side': sideOf(props.value) }),
      on: {
        pointerdown: (event, { el, api, props }) => api.connect.pointerdown(event, props.value, el),
      },
      bind: (el, { api, props }) => api.connect.bindPort(el, props.value),
    },
    edge: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ fill: 'none' }),
      bind: (el, { api, props }) => api.bindEdge(el, props.value),
    },
    unlink: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { props }) => {
        const edge = state.edges.find(e => e.id === props.value);
        // A pointer's shortcut for Delete on a node, inside the nodes' listbox: hidden, so the
        // listbox holds only options, and out of the tab order.
        return {
          type: 'button',
          tabIndex: -1,
          'aria-hidden': 'true',
          'aria-label': edge
            ? `Disconnect ${nodeOf(edge.from)} from ${nodeOf(edge.to)}`
            : undefined,
        };
      },
      on: { pointerdown: event => event.stopPropagation() },
      press: ({ api, props }, event) => {
        api.removeEdge(props.value, { reason: 'remove-press', event });
      },
      bind: (el, { api, props }) => api.bindUnlink(el, props.value),
    },
    wire: {
      attrs: () => ({ fill: 'none', 'aria-hidden': 'true' }),
      bind: (el, { api }) => api.bindWire(el),
    },
    lasso: {
      attrs: () => ({ 'aria-hidden': 'true' }),
      bind: (el, { api }) => api.lasso.bindStyle(el),
    },
    // React Flow's `<Controls>` panel: the zoom buttons as one named group. A press on it never
    // pans or lassos (`rootPointerdown` starts only on the surface itself).
    controls: {
      role: 'group',
      attrs: () => ({ 'aria-label': 'Zoom' }),
    },
    'zoom-in': {
      attrs: () => ({ type: 'button', 'aria-label': 'Zoom in' }),
      press: ({ api }, event) => {
        api.viewport.zoomBy(1.25, undefined, { reason: 'zoom-press', event });
      },
    },
    'zoom-out': {
      attrs: () => ({ type: 'button', 'aria-label': 'Zoom out' }),
      press: ({ api }, event) => {
        api.viewport.zoomBy(0.8, undefined, { reason: 'zoom-press', event });
      },
    },
    fit: {
      attrs: () => ({ type: 'button', 'aria-label': 'Fit all nodes' }),
      press: ({ api }, event) => {
        api.showAll({ reason: 'fit-press', event });
      },
    },
    zoom: {
      attrs: () => ({ 'aria-hidden': 'true' }),
      bind: (el, { store }) =>
        follow(
          store,
          () => {
            el.textContent = `${Math.round(store.get().viewport.zoom * 100)}%`;
          },
          () => undefined,
        ),
    },
    instructions: {
      attrs: (_state, { id }) => ({ id: id('instructions'), hidden: true }),
    },
  },
});
