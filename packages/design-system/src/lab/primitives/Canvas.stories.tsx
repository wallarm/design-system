// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { CanvasEdgeData, CanvasNodeData } from '@wallarm-org/behaviors';
import {
  CanvasEdge,
  CanvasFit,
  CanvasInstructions,
  CanvasLasso,
  CanvasNode,
  CanvasPort,
  CanvasRoot,
  CanvasUnlink,
  CanvasWire,
  CanvasWorld,
  CanvasZoom,
  CanvasZoomIn,
  CanvasZoomOut,
} from '@wallarm-org/behaviors/react';
import { Maximize, Minus, Plus, X } from '../../icons';

const meta = {
  title: 'Behaviors Lab/Primitives/Canvas',
  component: CanvasRoot,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Unstyled Canvas primitive on the behaviors kernel: UI SDK’s `canvas.tsx` node editor (behavior as UI SDK 220c1a0), composing the viewport, roving spatial focus, selection, move, lasso and connect behaviors on one store. Positions, edges, selection and viewport are triads with `details.cancel()`. The world transform, dragged nodes, edges, lasso and loose wire paint in `bind`, so a gesture renders nothing. UI SDK’s root hands its edges to a render prop; ours has none, so the story mirrors them from `onEdgesChange`. Parity with UI SDK (54 Playwright steps, Tab order included): 53 match; the other is the one oracle bug not copied, re-connecting a pair announcing “Connected …” while it disconnected (ours “Disconnected … from ….”). Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof CanvasRoot>;

export default meta;

const nodes: CanvasNodeData[] = [
  { id: 'prompt', label: 'User prompt', inputs: false, outputs: true },
  { id: 'search', label: 'Search docs', inputs: true, outputs: true },
  { id: 'draft', label: 'Draft answer', inputs: true, outputs: true },
  { id: 'check', label: 'Check facts', inputs: true, outputs: true },
  { id: 'reply', label: 'Reply', inputs: true, outputs: false },
];
const positions = {
  prompt: { x: 0, y: 112 },
  search: { x: 176, y: 24 },
  draft: { x: 352, y: 112 },
  check: { x: 528, y: 24 },
  reply: { x: 528, y: 200 },
};
const edges: CanvasEdgeData[] = [
  { id: 'prompt:out->search:in', from: 'prompt:out', to: 'search:in' },
  { id: 'search:out->draft:in', from: 'search:out', to: 'draft:in' },
  { id: 'prompt:out->draft:in', from: 'prompt:out', to: 'draft:in' },
  { id: 'draft:out->check:in', from: 'draft:out', to: 'check:in' },
];

const portClass =
  'absolute top-1/2 size-12 -translate-y-1/2 rounded-full border-2 border-bg-surface-1 bg-border-strong-primary data-[side=left]:-left-6 data-[side=right]:-right-6 data-connect:bg-(--color-text-primary) transition-[scale] ease-[ease] hover:scale-150 data-[connect=target]:scale-150';

/** canvas.tsx's Example. */
export const NodeEditor: StoryFn<typeof meta> = () => {
  const [shown, setShown] = useState(edges);
  return (
    <CanvasRoot
      nodes={nodes}
      defaultPositions={positions}
      defaultEdges={edges}
      onEdgesChange={setShown}
      data-testid='canvas'
      className='h-420 w-full max-w-1200 bg-bg-surface-2'
    >
      <CanvasWorld>
        <svg
          data-slot='canvas-edges'
          width='1'
          height='1'
          fill='none'
          className='pointer-events-none absolute top-0 left-0 overflow-visible stroke-text-primary'
        >
          {shown.map(edge => (
            <CanvasEdge key={edge.id} value={edge.id} strokeWidth={2} />
          ))}
          <CanvasWire strokeWidth={2} strokeDasharray='6 4' />
        </svg>
        {shown.map(edge => (
          <CanvasUnlink
            key={edge.id}
            value={edge.id}
            className='size-20 rounded-full bg-bg-surface-1'
          >
            <X />
          </CanvasUnlink>
        ))}
        {nodes.map(node => (
          <CanvasNode
            key={node.id}
            value={node.id}
            className='flex items-center px-16 bg-bg-surface-1 text-sm data-selected:bg-bg-light-brand data-lassoed:bg-bg-light-brand'
          >
            {node.label}
            {node.inputs && <CanvasPort side='in' className={portClass} />}
            {node.outputs && <CanvasPort side='out' className={portClass} />}
          </CanvasNode>
        ))}
      </CanvasWorld>
      <CanvasLasso className='box-content border border-border-strong-primary' />
      <div
        data-slot='canvas-controls'
        className='absolute right-12 bottom-12 flex items-center gap-2 p-4'
      >
        <CanvasZoomOut className='size-28'>
          <Minus />
        </CanvasZoomOut>
        <CanvasZoom className='w-40 text-center text-xs leading-20' />
        <CanvasZoomIn className='size-28'>
          <Plus />
        </CanvasZoomIn>
        <CanvasFit className='size-28'>
          <Maximize />
        </CanvasFit>
      </div>
      <CanvasInstructions>
        Arrow keys move to the nearest node. Alt with an arrow moves the selection. C connects from
        the focused node: arrows choose a port, Enter connects, and connecting a pair again
        disconnects it. Delete disconnects the node. Plus and minus zoom, 0 resets, 1 fits all.
      </CanvasInstructions>
    </CanvasRoot>
  );
};
