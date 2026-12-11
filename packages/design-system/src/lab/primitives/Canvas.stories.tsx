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
import { buttonBaseRecipe, buttonRecipe, cardRecipe, cn, focusRingClasses } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Canvas',
  component: CanvasRoot,
  parameters: { layout: 'padded' },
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

// No DS counterpart: the lab Canvas look, from DS tokens. A dotted surface that scales with the
// zoom, nodes drawn as small cards, ports and edges in the strong border color, the control row as
// ghost neutral icon buttons.
const root = cn(
  'h-420 w-full max-w-1200 rounded-12 bg-bg-surface-2 shadow-sm',
  'bg-[radial-gradient(var(--color-border-primary)_1px,transparent_1px)] bg-size-[calc(16px*var(--canvas-zoom,1))_calc(16px*var(--canvas-zoom,1))]',
  'cursor-grab active:cursor-grabbing data-connecting:cursor-crosshair',
);
const node = cn(
  cardRecipe({ color: 'primary', interactive: false, disabled: false }),
  focusRingClasses,
  'h-auto min-w-0 flex-row items-center gap-0 overflow-visible px-16 py-0 font-medium text-text-primary',
  'cursor-default data-dragging:cursor-grabbing data-dragging:shadow-md',
  'data-lassoed:bg-bg-light-brand data-selected:border-border-strong-brand data-selected:bg-bg-light-brand',
);
const port = cn(
  'absolute top-1/2 box-border size-12 -translate-y-1/2 rounded-full border-2 border-bg-surface-1 bg-bg-strong-primary',
  'transition-[scale,background-color] hover:scale-150 data-[side=left]:-left-7 data-[side=right]:-right-7',
  'data-[connect=candidate]:bg-bg-strong-brand data-[connect=source]:bg-bg-fill-brand data-[connect=target]:scale-150 data-[connect=target]:bg-bg-fill-brand',
);
const unlink = cn(
  focusRingClasses,
  'grid size-20 place-items-center rounded-full bg-bg-surface-1 p-0 text-text-secondary shadow-sm ring-1 ring-border-primary',
  'cursor-pointer hover:text-text-primary [&_svg]:size-12',
);
const lasso = 'box-content rounded-4 border-1 border-border-strong-brand bg-bg-light-brand/30';
const controls =
  'absolute end-12 bottom-12 flex items-center gap-2 rounded-12 bg-bg-surface-1 p-4 shadow-md';
const control = cn(
  buttonBaseRecipe({
    size: 'inline-edit',
    iconOnly: true,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
const zoom = 'w-40 text-center text-xs leading-20 tabular-nums text-text-secondary';

/** Drag Reply: it moves on an 8 px grid. Shift and drag on empty space to select with a lasso. Focus User prompt and press Right Arrow to reach Search docs, then press C, Right Arrow, Down Arrow and Enter: Search docs connects to Reply. Press 1 to fit every node. */
export const NodeEditor: StoryFn<typeof meta> = () => {
  // The root draws no edges: own them to render an edge and an unlink for each.
  const [links, setLinks] = useState(edges);

  const handleEdgesChange = (next: CanvasEdgeData[]) => setLinks(next);

  return (
    <CanvasRoot
      nodes={nodes}
      defaultPositions={positions}
      edges={links}
      onEdgesChange={handleEdgesChange}
      data-testid='canvas'
      className={root}
    >
      <CanvasWorld>
        <svg
          data-slot='canvas-edges'
          width='1'
          height='1'
          fill='none'
          className='pointer-events-none absolute top-0 left-0 overflow-visible'
        >
          {links.map(edge => (
            <CanvasEdge
              key={edge.id}
              value={edge.id}
              strokeWidth={2}
              className='stroke-border-strong-primary'
            />
          ))}
          <CanvasWire
            strokeWidth={2}
            strokeDasharray='6 4'
            className='stroke-text-primary data-snapped:[stroke-dasharray:none]'
          />
        </svg>
        {links.map(edge => (
          <CanvasUnlink key={edge.id} value={edge.id} className={unlink}>
            <X />
          </CanvasUnlink>
        ))}
        {nodes.map(item => (
          <CanvasNode key={item.id} value={item.id} className={node}>
            {item.label}
            {item.inputs && <CanvasPort side='in' className={port} />}
            {item.outputs && <CanvasPort side='out' className={port} />}
          </CanvasNode>
        ))}
      </CanvasWorld>
      <CanvasLasso className={lasso} />
      <div data-slot='canvas-controls' className={controls}>
        <CanvasZoomOut className={control}>
          <Minus />
        </CanvasZoomOut>
        <CanvasZoom className={zoom} />
        <CanvasZoomIn className={control}>
          <Plus />
        </CanvasZoomIn>
        <CanvasFit className={control}>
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
