// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { type FC, type ReactNode, type Ref, useState } from 'react';
import type {
  CanvasEdgesReason,
  CanvasSelectionReason,
  ChangeDetails,
  CanvasEdgeData as KernelEdge,
  CanvasNodeData as KernelNode,
  MoveReason,
  ViewportReason,
} from '@wallarm-org/behaviors';
import {
  CanvasFit,
  CanvasInstructions,
  CanvasLasso,
  CanvasPort,
  CanvasRoot,
  CanvasUnlink,
  CanvasWire,
  CanvasWorld,
  CanvasZoom,
  CanvasZoomIn,
  CanvasZoomOut,
  CanvasEdge as EdgePart,
  CanvasNode as NodePart,
} from '@wallarm-org/behaviors/react';
import { Maximize, Minus, Plus, X } from '../../icons';
import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { Toolbar, ToolbarItem } from '../Toolbar';

/** A node: its key, the name screen readers hear, and which ports it has. */
export type CanvasNodeData = KernelNode;
/** An edge from an output port (`node:out`) to an input port (`node:in`). */
export type CanvasEdgeData = KernelEdge;
/** A point in canvas units. */
export interface CanvasPoint {
  x: number;
  y: number;
}
/** Where the canvas origin sits on the surface, in CSS pixels, and its scale. */
export interface CanvasViewport {
  x: number;
  y: number;
  zoom: number;
}
export type CanvasPositionsChangeDetails = ChangeDetails<MoveReason>;
export type CanvasEdgesChangeDetails = ChangeDetails<CanvasEdgesReason>;
export type CanvasSelectionChangeDetails = ChangeDetails<CanvasSelectionReason>;
export type CanvasViewportChangeDetails = ChangeDetails<ViewportReason>;

export interface CanvasProps extends TestableProps {
  nodes: CanvasNodeData[];
  /** Each node's top left, in canvas units. */
  positions?: Record<string, CanvasPoint>;
  defaultPositions?: Record<string, CanvasPoint>;
  /** On a drop (snapped to 8), an Alt+arrow nudge or a call; `details.cancel()` keeps them. */
  onPositionsChange?: (
    positions: Record<string, CanvasPoint>,
    details: CanvasPositionsChangeDetails,
  ) => void;
  edges?: CanvasEdgeData[];
  defaultEdges?: CanvasEdgeData[];
  /** On a connection, an unlink press or Delete; `details.cancel()` keeps them. */
  onEdgesChange?: (edges: CanvasEdgeData[], details: CanvasEdgesChangeDetails) => void;
  /** The selected node keys. */
  selection?: string[];
  defaultSelection?: string[];
  /** On a click, Shift/Ctrl/⌘ click, Space, a lasso lifting, Escape or a press on empty space. */
  onSelectionChange?: (selection: string[], details: CanvasSelectionChangeDetails) => void;
  /** With neither this nor `defaultViewport`, every node is fitted a frame after mounting. */
  viewport?: CanvasViewport;
  defaultViewport?: CanvasViewport;
  /** On every pan and zoom (wheel, drag, pinch, keys, the control row); `details.cancel()` keeps it. */
  onViewportChange?: (viewport: CanvasViewport, details: CanvasViewportChangeDetails) => void;
  /** What screen readers hear about the keys. Defaults to the English instructions. */
  instructions?: ReactNode;
  className?: string;
  /** The surface: it takes the wheel, pans and draws the lasso. */
  ref?: Ref<HTMLDivElement>;
}

const instructionsText =
  'Arrow keys move to the nearest node. Alt with an arrow moves the selection. C connects from the focused node: arrows choose a port, Enter connects, and connecting a pair again disconnects it. Delete disconnects the node. Plus and minus zoom, 0 resets, 1 fits all.';

const rootClass =
  'relative box-border h-420 w-full overflow-hidden rounded-12 bg-bg-surface-2 bg-[radial-gradient(var(--color-border-primary)_1px,transparent_1px)] bg-size-[calc(16px*var(--canvas-zoom,1))_calc(16px*var(--canvas-zoom,1))] shadow-sm cursor-grab active:cursor-grabbing data-connecting:cursor-crosshair';
const nodeClass =
  'flex items-center box-border px-16 rounded-8 bg-bg-surface-1 text-sm font-medium text-text-primary shadow-sm cursor-default outline-none focus-visible:ring-3 focus-visible:ring-focus-primary data-lassoed:bg-bg-light-brand data-selected:bg-bg-light-brand data-selected:ring-1 data-selected:ring-border-strong-brand data-dragging:shadow-md data-dragging:cursor-grabbing';
const portClass =
  'absolute top-1/2 box-border size-12 -translate-y-1/2 rounded-full border-2 border-bg-surface-1 bg-border-strong-primary transition-[scale,background-color] ease-[ease] hover:scale-150 data-[side=left]:-left-6 data-[side=right]:-right-6 data-[connect=candidate]:bg-(--color-text-secondary) data-[connect=source]:bg-(--color-text-primary) data-[connect=target]:bg-(--color-text-primary) data-[connect=target]:scale-150';
const unlinkClass =
  'grid place-items-center box-border size-20 p-0 rounded-full bg-bg-surface-1 text-text-secondary shadow-sm ring-1 ring-border-strong-primary opacity-0 transition-opacity outline-none hover:opacity-100 hover:text-text-primary focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-focus-primary [&_svg]:size-12';
const controlClass = 'w-28 p-4';

/**
 * A node editor on the behaviors `canvas` primitive (UI SDK's `canvas.tsx`, behavior as 220c1a0):
 * nodes on a canvas that pans and zooms, selected by a click, Shift or a lasso, moved by a drag or
 * Alt with the arrows, wired port to port by a drag or with C, the arrows and Enter. The control row
 * is a lab `Toolbar`.
 */
export const Canvas: FC<CanvasProps> = ({
  nodes,
  edges,
  defaultEdges,
  onEdgesChange,
  instructions = instructionsText,
  className,
  'data-testid': testId,
  ...props
}) => {
  // The edges on screen: UI SDK's root hands them to its children; ours mirrors what went through.
  const [ownEdges, setOwnEdges] = useState(defaultEdges ?? []);
  const shown = edges ?? ownEdges;
  const handleEdgesChange = (next: CanvasEdgeData[], details: CanvasEdgesChangeDetails) => {
    onEdgesChange?.(next, details);
    if (!details.canceled) setOwnEdges(next);
  };
  const sub = (slot: string) => (testId ? `${testId}--${slot}` : undefined);

  return (
    <CanvasRoot
      {...props}
      nodes={nodes}
      edges={edges}
      defaultEdges={defaultEdges}
      onEdgesChange={handleEdgesChange}
      data-testid={testId}
      className={cn(rootClass, className)}
    >
      <CanvasWorld>
        <svg
          data-slot='canvas-edges'
          width='1'
          height='1'
          fill='none'
          className='pointer-events-none absolute top-0 left-0 overflow-visible'
        >
          {shown.map(edge => (
            <EdgePart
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
        {shown.map(edge => (
          <CanvasUnlink key={edge.id} value={edge.id} className={unlinkClass}>
            <X />
          </CanvasUnlink>
        ))}
        {nodes.map(node => (
          <NodePart key={node.id} value={node.id} className={nodeClass}>
            {node.label}
            {node.inputs && <CanvasPort side='in' className={portClass} />}
            {node.outputs && <CanvasPort side='out' className={portClass} />}
          </NodePart>
        ))}
      </CanvasWorld>
      <CanvasLasso className='box-content rounded-4 border border-border-strong-primary bg-bg-light-primary/60' />
      <Toolbar
        aria-label='Zoom'
        data-testid={sub('controls')}
        className='absolute right-12 bottom-12 gap-2 rounded-12 bg-bg-surface-1 p-4 shadow-md'
      >
        <ToolbarItem
          asChild
          variant='ghost'
          color='neutral'
          size='inline-edit'
          className={controlClass}
          data-testid={sub('zoom-out')}
        >
          <CanvasZoomOut>
            <Minus />
          </CanvasZoomOut>
        </ToolbarItem>
        <CanvasZoom
          data-testid={sub('zoom')}
          className='w-40 text-center text-xs leading-20 tabular-nums text-text-secondary'
        />
        <ToolbarItem
          asChild
          variant='ghost'
          color='neutral'
          size='inline-edit'
          className={controlClass}
          data-testid={sub('zoom-in')}
        >
          <CanvasZoomIn>
            <Plus />
          </CanvasZoomIn>
        </ToolbarItem>
        <ToolbarItem
          asChild
          variant='ghost'
          color='neutral'
          size='inline-edit'
          className={controlClass}
          data-testid={sub('fit')}
        >
          <CanvasFit>
            <Maximize />
          </CanvasFit>
        </ToolbarItem>
      </Toolbar>
      <CanvasInstructions>{instructions}</CanvasInstructions>
    </CanvasRoot>
  );
};

Canvas.displayName = 'Canvas';
