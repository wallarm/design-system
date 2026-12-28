// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useState } from 'react';

import type {
  CanvasEdgeData,
  CanvasNodeData,
  ChangeDetails,
  MovePoint,
  MoveReason,
  Viewport,
} from '@wallarm-org/behaviors';
import {
  CanvasControls,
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
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Maximize, Minus, Plus, X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Canvas',
  component: CanvasRoot,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof CanvasRoot>;

export default meta;

const NODES: CanvasNodeData[] = [
  { id: 'prompt', label: 'User prompt', inputs: false, outputs: true },
  { id: 'search', label: 'Search docs', inputs: true, outputs: true },
  { id: 'draft', label: 'Draft answer', inputs: true, outputs: true },
  { id: 'check', label: 'Check facts', inputs: true, outputs: true },
  { id: 'reply', label: 'Reply', inputs: true, outputs: false },
];
const POSITIONS: Record<string, MovePoint> = {
  prompt: { x: 0, y: 112 },
  search: { x: 176, y: 24 },
  draft: { x: 352, y: 112 },
  check: { x: 528, y: 24 },
  reply: { x: 528, y: 200 },
};
const EDGES: CanvasEdgeData[] = [
  { id: 'prompt:out->search:in', from: 'prompt:out', to: 'search:in' },
  { id: 'search:out->draft:in', from: 'search:out', to: 'draft:in' },
  { id: 'prompt:out->draft:in', from: 'prompt:out', to: 'draft:in' },
  { id: 'draft:out->check:in', from: 'draft:out', to: 'check:in' },
];
const KEYS =
  'Arrow keys move to the nearest node. Alt with an arrow moves the selection. C connects from the focused node: arrows choose a port, Enter connects, and connecting a pair again disconnects it. Delete disconnects the node. Plus and minus zoom, 0 resets, 1 fits all.';

/** Drag Reply: it moves on an 8 px grid. Shift and drag on empty space to select with a lasso. Focus User prompt and press Right Arrow to reach Search docs, then press C, Right Arrow, Down Arrow and Enter: Search docs connects to Reply. Press 1 to fit every node. */
export const NodeEditor: StoryFn<typeof meta> = () => {
  // The root draws no edges: own them to render an edge and an unlink for each.
  const [edges, setEdges] = useState(EDGES);

  const handleEdgesChange = (next: CanvasEdgeData[]) => setEdges(next);

  return (
    <CanvasRoot
      nodes={NODES}
      defaultPositions={POSITIONS}
      edges={edges}
      onEdgesChange={handleEdgesChange}
      data-testid='canvas'
    >
      <CanvasWorld>
        <svg width='1' height='1' fill='none'>
          {edges.map(edge => (
            <CanvasEdge key={edge.id} value={edge.id} strokeWidth={2} />
          ))}
          <CanvasWire strokeWidth={2} strokeDasharray='6 4' />
        </svg>
        {edges.map(edge => (
          <CanvasUnlink key={edge.id} value={edge.id}>
            <X />
          </CanvasUnlink>
        ))}
        {NODES.map(node => (
          <CanvasNode key={node.id} value={node.id}>
            {node.label}
            {node.inputs && <CanvasPort side='in' />}
            {node.outputs && <CanvasPort side='out' />}
          </CanvasNode>
        ))}
      </CanvasWorld>
      <CanvasLasso />
      <CanvasControls>
        <CanvasZoomOut>
          <Minus />
        </CanvasZoomOut>
        <CanvasZoom />
        <CanvasZoomIn>
          <Plus />
        </CanvasZoomIn>
        <CanvasFit>
          <Maximize />
        </CanvasFit>
      </CanvasControls>
      <CanvasInstructions>{KEYS}</CanvasInstructions>
    </CanvasRoot>
  );
};

const HOME: Viewport = { x: 24, y: 24, zoom: 1 };

/**
 * The page owns the positions, the selection and the viewport, so it can show and set them. Click
 * or Shift+click nodes: the selection line follows. Press Select all, or Reset view to go back to
 * 100% at the top left. The nodes are 160 × 56 (`nodeSize`).
 */
export const Controlled: StoryFn<typeof meta> = () => {
  const [positions, setPositions] = useState(POSITIONS);
  const [selection, setSelection] = useState<string[]>([]);
  const [viewport, setViewport] = useState(HOME);

  const handlePositionsChange = (next: Record<string, MovePoint>) => setPositions(next);
  const handleSelectionChange = (next: string[]) => setSelection(next);
  const handleViewportChange = (next: Viewport) => setViewport(next);
  const handleSelectAll = () => setSelection(NODES.map(node => node.id));
  const handleReset = () => setViewport(HOME);

  return (
    <>
      <CanvasRoot
        nodes={NODES}
        positions={positions}
        onPositionsChange={handlePositionsChange}
        defaultEdges={EDGES}
        selection={selection}
        onSelectionChange={handleSelectionChange}
        viewport={viewport}
        onViewportChange={handleViewportChange}
        nodeSize={{ width: 160, height: 56 }}
        data-testid='canvas'
      >
        <CanvasWorld>
          <svg width='1' height='1' fill='none'>
            {EDGES.map(edge => (
              <CanvasEdge key={edge.id} value={edge.id} strokeWidth={2} />
            ))}
          </svg>
          {NODES.map(node => (
            <CanvasNode key={node.id} value={node.id}>
              {node.label}
              {node.inputs && <CanvasPort side='in' />}
              {node.outputs && <CanvasPort side='out' />}
            </CanvasNode>
          ))}
        </CanvasWorld>
        <CanvasInstructions>{KEYS}</CanvasInstructions>
      </CanvasRoot>
      <div>
        <button type='button' onClick={handleSelectAll}>
          Select all
        </button>
        <button type='button' onClick={handleReset}>
          Reset view
        </button>
      </div>
      <output>
        Selected: {selection.length ? selection.join(', ') : 'none'}. Zoom{' '}
        {Math.round(viewport.zoom * 100)}%.
      </output>
    </>
  );
};

/** Drag a node or press Alt with an arrow: it moves. Press Lock layout and try again: `details.cancel()` in `onPositionsChange` keeps every node where it is, and the line below says what was refused. */
export const LockedLayout: StoryFn<typeof meta> = () => {
  const [locked, setLocked] = useState(false);
  const [refused, setRefused] = useState('nothing yet');

  const handlePositionsChange = (
    _next: Record<string, MovePoint>,
    details: ChangeDetails<MoveReason>,
  ) => {
    if (!locked) return;
    details.cancel();
    setRefused(details.reason);
  };
  const handleLock = () => setLocked(value => !value);

  return (
    <>
      <CanvasRoot
        nodes={NODES}
        defaultPositions={POSITIONS}
        defaultEdges={EDGES}
        onPositionsChange={handlePositionsChange}
        data-testid='canvas'
      >
        <CanvasWorld>
          <svg width='1' height='1' fill='none'>
            {EDGES.map(edge => (
              <CanvasEdge key={edge.id} value={edge.id} strokeWidth={2} />
            ))}
          </svg>
          {NODES.map(node => (
            <CanvasNode key={node.id} value={node.id}>
              {node.label}
              {node.inputs && <CanvasPort side='in' />}
              {node.outputs && <CanvasPort side='out' />}
            </CanvasNode>
          ))}
        </CanvasWorld>
        <CanvasInstructions>{KEYS}</CanvasInstructions>
      </CanvasRoot>
      <div>
        <button type='button' aria-pressed={locked} onClick={handleLock}>
          Lock layout
        </button>
        <output>Refused: {refused}</output>
      </div>
    </>
  );
};

/** The canvas starts with no nodes. Press Add a step: a node joins at the end of the row, and the canvas takes it with its position. Connect two steps with a drag from a port. */
export const Empty: StoryFn<typeof meta> = () => {
  const [nodes, setNodes] = useState<CanvasNodeData[]>([]);
  const [positions, setPositions] = useState<Record<string, MovePoint>>({});

  const handlePositionsChange = (next: Record<string, MovePoint>) => setPositions(next);
  const handleAdd = () => {
    const id = `step-${nodes.length + 1}`;
    setNodes(current => [
      ...current,
      { id, label: `Step ${current.length + 1}`, inputs: true, outputs: true },
    ]);
    setPositions(current => ({ ...current, [id]: { x: nodes.length * 176, y: 0 } }));
  };

  return (
    <>
      <CanvasRoot
        nodes={nodes}
        positions={positions}
        onPositionsChange={handlePositionsChange}
        defaultViewport={HOME}
        data-testid='canvas'
      >
        <CanvasWorld>
          {nodes.map(node => (
            <CanvasNode key={node.id} value={node.id}>
              {node.label}
              <CanvasPort side='in' />
              <CanvasPort side='out' />
            </CanvasNode>
          ))}
        </CanvasWorld>
        <CanvasInstructions>{KEYS}</CanvasInstructions>
      </CanvasRoot>
      <button type='button' onClick={handleAdd}>
        Add a step
      </button>
    </>
  );
};
