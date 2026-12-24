// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import {
  type ChangeDetails,
  type ConnectDraft,
  type ConnectReason,
  createChange,
  createConnect,
  definePrimitive,
  edgePath,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

import { place } from './surface';

// oxlint-disable-next-line no-redeclare -- the node's data type and its part share the name, as TypeScript merges a type with a value
export interface FlowNode {
  value: string;
  label: string;
  x: number;
  y: number;
}

export interface FlowEdge {
  from: string;
  to: string;
}

export interface FlowState {
  nodes: FlowNode[];
  edges: FlowEdge[];
  connecting: ConnectDraft | null;
}

export interface FlowOptions {
  nodes: FlowNode[];
  onEdgesChange?: (edges: FlowEdge[], details: ChangeDetails<ConnectReason>) => void;
}

const size = { width: 112, height: 40 };

const nodeOf = (port: string) => port.slice(0, port.lastIndexOf(':'));

function portPoint(nodes: FlowNode[], port: string) {
  const node = nodes.find(other => other.value === nodeOf(port));
  return {
    x: (node?.x ?? 0) + (port.endsWith(':out') ? size.width : 0),
    y: (node?.y ?? 0) + size.height / 2,
  };
}

/**
 * UI SDK's `connect` example: drag from Prompt's out port to another node's in port to connect
 * them, or focus a node and press C, then arrows, Enter or Escape. The loose edge and the ports'
 * roles are painted in `bind`, so drawing renders nothing.
 */
export const flow = definePrimitive({
  name: 'flow',
  state: (options: FlowOptions): FlowState => ({
    nodes: options.nodes,
    edges: [],
    connecting: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    // UI SDK reads the root with `context.element('root')`; our kernel has none, so the root holds it.
    let root: HTMLElement | null = null;
    const connect = createConnect<FlowState>(ctx, {
      draft: 'connecting',
      canConnect: (from, to) =>
        from.endsWith(':out') &&
        to.endsWith(':in') &&
        nodeOf(from) !== nodeOf(to) &&
        !store.get().edges.some(edge => edge.from === from && edge.to === to),
      point: (clientX, clientY) => {
        const box = root?.getBoundingClientRect();
        return { x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) };
      },
      label: port => store.get().nodes.find(node => node.value === nodeOf(port))?.label ?? port,
      connect: (from, to, details) =>
        change('edges', [...store.get().edges, { from, to }], details),
    });
    return {
      connect,
      holdRoot(el: HTMLElement) {
        root = el;
        return () => {
          root = null;
        };
      },
      nodeKeydown(event: KeyboardEvent, node: string) {
        if (connect.keydown(event)) return;
        if (event.key.toLowerCase() !== 'c' || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        connect.start(`${node}:out`);
      },
    };
  },
  slots: {
    root: { bind: (el, { api }) => api.holdRoot(el) },
    node: {
      role: 'button',
      focus: 'tab-stop',
      props: slotProps<{ value: string; x: number; y: number }>({ value: true, x: true, y: true }),
      attrs: (state, { props }) => {
        const to = state.edges
          .filter(edge => nodeOf(edge.from) === props.value)
          .map(edge => state.nodes.find(other => other.value === nodeOf(edge.to))?.label);
        return {
          tabIndex: 0,
          'aria-description': to.length ? `Connected to ${to.join(', ')}.` : undefined,
        };
      },
      on: { keydown: (event, { api, props }) => api.nodeKeydown(event, props.value) },
      // UI SDK places the node with its `attrs` style; our attrs carry no style.
      bind: place,
      update: place,
    },
    port: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (_state, { props }) => ({
        'aria-hidden': 'true',
        'data-side': props.value.endsWith(':out') ? 'right' : 'left',
      }),
      on: {
        pointerdown: (event, { el, api, props }) => api.connect.pointerdown(event, props.value, el),
      },
      bind: (el, { api, props }) => api.connect.bindPort(el, props.value),
    },
    edge: {
      props: slotProps<{ value: string; from: string; to: string }>({
        value: true,
        from: true,
        to: true,
      }),
      attrs: (state, { props }) => ({
        d: edgePath(portPoint(state.nodes, props.from), portPoint(state.nodes, props.to)).d,
      }),
    },
    draft: {
      bind: (el, { api }) =>
        api.connect.bindDraft(
          el,
          (draft, state) =>
            edgePath(
              portPoint(state.nodes, draft.from),
              draft.to ? portPoint(state.nodes, draft.to) : draft,
            ).d,
        ),
    },
  },
});

export const {
  Root: Flow,
  Node: FlowNode,
  Port: FlowPort,
  Edge: FlowEdgePath,
  Draft: FlowDraft,
} = createParts(flow, { root: 'div', node: 'div', port: 'span', edge: 'path', draft: 'path' });
