import { useState } from 'react';

import {
  type ChangeDetails,
  type ConnectDraft,
  type ConnectReason,
  createChange,
  createConnect,
  definePrimitive,
  type EdgeEnd,
  type EdgeShape,
  edgePath,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cardRecipe, cn, focusRingClasses } from '../../../../recipes';

// The primitive of the "createConnect" page, as the page writes it: nodes with ports on a board.
// A pointer drags a loose line out of an output port and lets go on an input port; Enter on a node
// starts the same from the keyboard. Saved edges and the loose line are drawn with `edgePath`.

interface FlowNode {
  value: string;
  label: string;
  x: number;
  y: number;
}

interface FlowEdge {
  from: string;
  to: string;
}

interface FlowState {
  /** The saved connections. */
  edges: FlowEdge[];
  /** The connection being drawn, or `null`. */
  connecting: ConnectDraft | null;
}

interface FlowOptions {
  onEdgesChange?: (edges: FlowEdge[], details: ChangeDetails<ConnectReason>) => void;
}

// Every node is 120 × 48, in board pixels.
const NODE = { width: 120, height: 48 };
const NODES: FlowNode[] = [
  { value: 'attacks', label: 'Attacks', x: 16, y: 64 },
  { value: 'block', label: 'Block', x: 224, y: 16 },
  { value: 'alert', label: 'Alert', x: 224, y: 112 },
];

const nodeOf = (port: string) => port.slice(0, port.lastIndexOf(':'));
const labelOf = (key: string) => NODES.find(node => node.value === key)?.label ?? key;

/** Where a port sits on the board: an output on its node's right edge, an input on its left. */
function portPoint(port: string): EdgeEnd {
  const node = NODES.find(other => other.value === nodeOf(port));
  const out = port.endsWith(':out');
  return {
    x: (node?.x ?? 0) + (out ? NODE.width : 0),
    y: (node?.y ?? 0) + NODE.height / 2,
    side: out ? 'right' : 'left',
  };
}

/** The loose line: from its port to the port it snapped to, or to the pointer. */
function draftPath(draft: ConnectDraft) {
  const from = portPoint(draft.from);
  const to: EdgeEnd = draft.to
    ? portPoint(draft.to)
    : { x: draft.x, y: draft.y, side: from.side === 'right' ? 'left' : 'right' };
  return edgePath(from, to).d;
}

const flow = definePrimitive({
  name: 'flow',
  state: (_options: FlowOptions): FlowState => ({ edges: [], connecting: null }),
  api: ctx => {
    const change = createChange(ctx);
    // The board, so `point` can turn client pixels into board pixels.
    let board: HTMLElement | null = null;
    const connect = createConnect<FlowState>(ctx, {
      draft: 'connecting',
      canConnect: (from, to) =>
        from.endsWith(':out') &&
        to.endsWith(':in') &&
        !ctx.store.get().edges.some(edge => edge.from === from && edge.to === to),
      point: (clientX, clientY) => {
        const box = board?.getBoundingClientRect();
        return { x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) };
      },
      label: port => labelOf(nodeOf(port)),
      connect: (from, to, details) =>
        change('edges', [...ctx.store.get().edges, { from, to }], details),
    });
    return {
      connect,
      holdBoard(el: HTMLElement) {
        board = el;
        return () => {
          board = null;
        };
      },
    };
  },
  slots: {
    root: { role: 'group', bind: (el, { api }) => api.holdBoard(el) },
    node: {
      role: 'button',
      focus: 'tab-stop',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { props }) => {
        const to = state.edges
          .filter(edge => nodeOf(edge.from) === props.value)
          .map(edge => labelOf(nodeOf(edge.to)));
        return {
          tabIndex: 0,
          'aria-description': to.length ? `Connected to ${to.join(', ')}.` : undefined,
        };
      },
      on: {
        keydown: (event, { api, props }) => {
          if (api.connect.keydown(event)) return;
          if (event.key !== 'Enter') return;
          event.preventDefault();
          api.connect.start(`${props.value}:out`);
        },
      },
    },
    port: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ 'aria-hidden': 'true' }),
      on: {
        pointerdown: (event, { el, api, props }) => api.connect.pointerdown(event, props.value, el),
      },
      bind: (el, { api, props }) => api.connect.bindPort(el, props.value),
    },
    edge: {
      props: slotProps<{ from: string; to: string }>({ from: true, to: true }),
      attrs: (_state, { props }) => ({
        d: edgePath(portPoint(props.from), portPoint(props.to)).d,
      }),
    },
    draft: {
      bind: (el, { api }) => api.connect.bindDraft(el, draftPath),
    },
  },
});

const Flow = createParts(flow, {
  root: 'div',
  node: 'div',
  port: 'span',
  edge: 'path',
  draft: 'path',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Canvas/createConnect',
  component: Flow.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Flow.Root>;

export default meta;

const boardClass =
  'relative box-border h-[176px] w-[360px] shrink-0 rounded-10 bg-bg-light-primary ring-1 ring-inset ring-border-primary-light';
// The edge layer: an SVG over the board, not hit-tested. `fill='none'` keeps the DS base fill off.
const edgesClass =
  'pointer-events-none absolute inset-0 size-full overflow-visible stroke-text-primary stroke-[1.5]';
const draftClass = '[stroke-dasharray:4_3]';
// A node looks like an interactive DS Card; its ports stick out of its edges, so it doesn't clip.
const nodeClass = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  focusRingClasses,
  'absolute h-[48px] w-[120px] min-w-0 items-center justify-center overflow-visible py-0 font-medium text-text-primary',
);
const nodePlace: Record<string, string> = {
  attacks: 'left-[16px] top-[64px]',
  block: 'left-[224px] top-[16px]',
  alert: 'left-[224px] top-[112px]',
};
// A port: a ring, tinted while it can take the line, filled as its source or target.
const portClass = cn(
  'absolute top-1/2 -mt-5 box-border size-10 cursor-crosshair touch-none rounded-full border border-border-strong-primary bg-bg-surface-1 transition-[scale]',
  'data-[connect=candidate]:bg-bg-light-brand data-[connect=source]:bg-bg-strong-primary data-[connect=target]:scale-150 data-[connect=target]:bg-bg-strong-primary',
);
const outClass = cn(portClass, '-right-6');
const inClass = cn(portClass, '-left-6');
const logClass = 'text-xs text-text-secondary';
const buttonClass = cn(
  'inline-flex h-28 items-center rounded-8 border border-border-primary bg-bg-surface-1 px-8 text-sm text-text-primary hover:bg-bg-surface-2',
  focusRingClasses,
);

/** Drag from the dot on the right of Attacks toward Block: the dashed line snaps onto Block's input within 28 px, and letting go there connects them. Or focus Attacks, press Enter, press Down to choose Alert, and press Enter again. Escape cancels. A connected input no longer takes a line. */
export const Basic: StoryFn<typeof meta> = () => {
  const [edges, setEdges] = useState<FlowEdge[]>([]);
  const [reason, setReason] = useState<ConnectReason | null>(null);
  const [round, setRound] = useState(0);
  const handleEdgesChange = (next: FlowEdge[], details: ChangeDetails<ConnectReason>) => {
    setEdges(next);
    setReason(details.reason);
  };
  const handleReset = () => {
    setEdges([]);
    setReason(null);
    setRound(round + 1);
  };
  return (
    <div className='flex flex-col items-start gap-8'>
      <Flow.Root
        key={round}
        aria-label='Flow'
        onEdgesChange={handleEdgesChange}
        className={boardClass}
        data-testid='connect-flow'
      >
        <svg fill='none' aria-hidden='true' className={edgesClass}>
          {edges.map(edge => (
            <Flow.Edge key={`${edge.from}>${edge.to}`} from={edge.from} to={edge.to} />
          ))}
          <Flow.Draft className={draftClass} />
        </svg>
        {NODES.map(node => (
          <Flow.Node
            key={node.value}
            value={node.value}
            aria-label={node.label}
            className={cn(nodeClass, nodePlace[node.value])}
          >
            {node.label}
            {node.value === 'attacks' ? (
              <Flow.Port value='attacks:out' className={outClass} />
            ) : (
              <Flow.Port value={`${node.value}:in`} className={inClass} />
            )}
          </Flow.Node>
        ))}
      </Flow.Root>
      <div className='flex items-center gap-8'>
        <p className={logClass}>
          Edges: {edges.length} · Last change: {reason ?? 'none'}
        </p>
        <button type='button' className={buttonClass} onClick={handleReset}>
          Reset
        </button>
      </div>
    </div>
  );
};

// The edgePath story: the same two ends, drawn in each shape, with a dot on `mid`.
const SHAPES: EdgeShape[] = ['straight', 'step', 'curve'];
const FROM: EdgeEnd = { x: 16, y: 20, side: 'right' };
const TO: EdgeEnd = { x: 144, y: 76, side: 'left' };
const shapeClass =
  'h-[96px] w-[160px] overflow-visible rounded-8 bg-bg-light-primary stroke-text-primary stroke-[1.5]';
const midClass = 'fill-text-primary stroke-none';
const shapeLabel = 'text-xs text-text-secondary';

/** The same two ends in each shape. The dot is `mid`, where a label or an unlink button goes. `step` turns at right angles with rounded corners; `curve` leaves each end along its side. */
export const Shapes: StoryFn<typeof meta> = () => (
  <div className='flex flex-wrap gap-16' data-testid='connect-shapes'>
    {SHAPES.map(shape => {
      const { d, mid } = edgePath(FROM, TO, { shape });
      return (
        <figure key={shape} className='m-0 flex flex-col gap-4'>
          <svg fill='none' aria-hidden='true' className={shapeClass}>
            <path d={d} />
            <circle cx={mid.x} cy={mid.y} r={3} className={midClass} />
          </svg>
          <figcaption className={shapeLabel}>{shape}</figcaption>
        </figure>
      );
    })}
  </div>
);
