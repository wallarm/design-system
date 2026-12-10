// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { type FC, type ReactNode, type Ref, useRef, useState } from 'react';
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
import { buttonBaseVariants } from '../../../components/ButtonBase/classes';
import { Maximize, Minus, Plus, X } from '../../../icons';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';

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
// Each union is what the lab's senders send: the kernel's `imperative` comes only from its api
// calls (`setPositions`, `addEdge`, `select`, …), which the lab doesn't expose, except the mount
// auto-fit, the component's own call (R222).
/** A drop of a drag, or an Alt+arrow nudge. */
export type CanvasPositionsChangeReason = Extract<MoveReason, 'drag' | 'move-key'>;
export type CanvasPositionsChangeDetails = ChangeDetails<CanvasPositionsChangeReason>;
/** A connection (`drag`, `connect-key`), an unlink press, or Delete / Backspace on a node. */
export type CanvasEdgesChangeReason = Extract<
  CanvasEdgesReason,
  'drag' | 'connect-key' | 'remove-press'
>;
export type CanvasEdgesChangeDetails = ChangeDetails<CanvasEdgesChangeReason>;
/** A press (a node, Space, empty space), Escape, or a lasso lifting. */
export type CanvasSelectionChangeReason = Extract<
  CanvasSelectionReason,
  'item-press' | 'escape-key' | 'lasso'
>;
export type CanvasSelectionChangeDetails = ChangeDetails<CanvasSelectionChangeReason>;
/** Every viewport word, `imperative` included: the fit a frame after mounting sends it. */
export type CanvasViewportChangeReason = ViewportReason;
export type CanvasViewportChangeDetails = ChangeDetails<CanvasViewportChangeReason>;

type KernelPositionsChange = (
  positions: Record<string, CanvasPoint>,
  details: ChangeDetails<MoveReason>,
) => void;
type KernelEdgesChange = (
  edges: CanvasEdgeData[],
  details: ChangeDetails<CanvasEdgesReason>,
) => void;
type KernelSelectionChange = (
  selection: string[],
  details: ChangeDetails<CanvasSelectionReason>,
) => void;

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
  'absolute top-1/2 box-border size-12 -translate-y-1/2 rounded-full border-2 border-bg-surface-1 bg-bg-strong-primary transition-[scale,background-color] ease-[ease] hover:scale-150 data-[side=left]:-left-6 data-[side=right]:-right-6 data-[connect=candidate]:bg-bg-strong-brand data-[connect=source]:bg-bg-fill-brand data-[connect=target]:bg-bg-fill-brand data-[connect=target]:scale-150';
const unlinkClass =
  'grid place-items-center box-border size-20 p-0 rounded-full bg-bg-surface-1 text-text-secondary shadow-sm ring-1 ring-border-strong-primary opacity-0 transition-opacity outline-none hover:opacity-100 hover:text-text-primary focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-focus-primary [&_svg]:size-12';
// A 28 px icon-only ghost neutral `Button`: `buttonBaseVariants` plus Button's file-private
// ghost/neutral recipe, copied (as lab ToolbarItem does).
const controlClass = cn(
  buttonBaseVariants({
    size: 'inline-edit',
    iconOnly: true,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  'text-text-primary disabled:opacity-50 focus-visible:ring-focus-primary bg-transparent border-1 border-transparent hover:not-disabled:bg-states-primary-hover active:not-disabled:bg-states-primary-pressed focus-visible:border-border-primary',
);

/**
 * A node editor on the behaviors `canvas` primitive (UI SDK's `canvas.tsx`, behavior as 220c1a0):
 * nodes on a canvas that pans and zooms, selected by a click, Shift or a lasso, moved by a drag or
 * Alt with the arrows, wired port to port by a drag or with C, the arrows and Enter. The control row
 * is three plain buttons drawn like a ghost `Button`, each a tab stop, as in UI SDK.
 */
export const Canvas: FC<CanvasProps> = ({
  nodes,
  edges,
  defaultEdges,
  onEdgesChange,
  onPositionsChange,
  onSelectionChange,
  instructions = instructionsText,
  className,
  'data-testid': testId,
  ...props
}) => {
  // The edges on screen: UI SDK's root hands them to its children; ours mirrors each change the
  // kernel commits. As `createChange` does, a change is committed unless canceled or superseded by
  // a change asked from inside its callback (the inner one wins), so count the asks.
  const [ownEdges, setOwnEdges] = useState(defaultEdges ?? []);
  const asks = useRef(0);
  const shown = edges ?? ownEdges;
  const handleEdgesChange = (next: CanvasEdgeData[], details: CanvasEdgesChangeDetails) => {
    asks.current += 1;
    const ask = asks.current;
    onEdgesChange?.(next, details);
    if (!details.canceled && asks.current === ask) setOwnEdges(next);
  };
  const controls = testId ? `${testId}--controls` : undefined;

  return (
    <CanvasRoot
      {...props}
      nodes={nodes}
      edges={edges}
      defaultEdges={defaultEdges}
      onEdgesChange={handleEdgesChange as KernelEdgesChange}
      onPositionsChange={onPositionsChange as KernelPositionsChange | undefined}
      onSelectionChange={onSelectionChange as KernelSelectionChange | undefined}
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
      <div
        data-slot='canvas-controls'
        data-testid={controls}
        className='absolute right-12 bottom-12 flex items-center gap-2 rounded-12 bg-bg-surface-1 p-4 shadow-md'
      >
        <CanvasZoomOut className={controlClass}>
          <Minus />
        </CanvasZoomOut>
        <CanvasZoom className='w-40 text-center text-xs leading-20 tabular-nums text-text-secondary' />
        <CanvasZoomIn className={controlClass}>
          <Plus />
        </CanvasZoomIn>
        <CanvasFit className={controlClass}>
          <Maximize />
        </CanvasFit>
      </div>
      <CanvasInstructions>{instructions}</CanvasInstructions>
    </CanvasRoot>
  );
};

Canvas.displayName = 'Canvas';
