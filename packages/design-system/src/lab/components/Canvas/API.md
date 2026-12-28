# Lab Canvas — API sketch

A new widget (no DS counterpart): a node editor on the behaviors `canvas` primitive, replicating UI
SDK's `examples/experiments/react/canvas.tsx` (behavior as UI SDK `220c1a0`, the oracle). Nodes sit
on a canvas that pans and zooms; a click, Shift/Ctrl/⌘ click, Space or a lasso selects; a drag or
Alt with the arrows moves the selection on an 8 px grid; a drag from an output port, or C with the
arrows and Enter, connects to another node's input, and connecting a pair again disconnects it. The
control row is three plain buttons drawn like a 28 px ghost `Button` (`buttonBaseVariants` plus
Button's ghost/neutral recipe), each a tab stop as in UI SDK. UI SDK's layout, DS tokens for color,
DS icons. No Ark/Zag type or import; flat named exports only.

## Parts

`Canvas` renders every part itself from `nodes` and the edges; there are no sub-components to compose.

| Part | Element | `data-slot` | Test id |
| --- | --- | --- | --- |
| surface (`ref`, `className`) | `div`, takes the wheel, pans, draws the lasso | `canvas` | `{id}` |
| world | `div` `role="listbox"` `aria-roledescription="canvas"`, one transform for everything | `canvas-world` | `{id}--world` |
| node | `div` `role="option"` `aria-roledescription="node"`, roving tab stop | `canvas-node` | `{id}--node` |
| port | `span` `aria-hidden`, `data-side` `left`/`right` | `canvas-port` | `{id}--port` |
| edge | `path` in an `svg[data-slot=canvas-edges]` | `canvas-edge` | `{id}--edge` |
| unlink | `button` `tabindex=-1` at the edge's middle | `canvas-unlink` | `{id}--unlink` |
| wire (the loose edge) | `path` | `canvas-wire` | `{id}--wire` |
| lasso | `div` `aria-hidden` | `canvas-lasso` | `{id}--lasso` |
| control row | `div` holding the zoom buttons | `canvas-controls` | `{id}--controls` |
| zoom out / level / in / fit | `button` / `span` / `button` / `button` | `canvas-zoom-out`, `canvas-zoom`, `canvas-zoom-in`, `canvas-fit` | `{id}--zoom-out`, `{id}--zoom`, `{id}--zoom-in`, `{id}--fit` |
| instructions | `div` `hidden`, the world's `aria-describedby` | `canvas-instructions` | `{id}--instructions` |

State attributes: the surface `data-connecting` while a wire is drawn, `data-panning` while a drag pans it, and `--canvas-zoom`; a node
`aria-selected`, `data-selected`, `data-lassoed` (under the lasso), `data-dragging`, and an
`aria-description` of its connections; a port `data-connect` `source`/`candidate`/`target`; the
wire `data-snapped`. Everything that moves while a pointer drags is painted in `bind`, so a gesture
renders nothing.

## Props

```ts
type CanvasNodeData = { id: string; label: string; inputs: boolean; outputs: boolean };
type CanvasEdgeData = { id: string; from: string; to: string };   // from `node:out` to `node:in`
interface CanvasPoint { x: number; y: number }
interface CanvasViewport { x: number; y: number; zoom: number }

type CanvasPositionsChangeReason = 'drag' | 'move-key';
type CanvasEdgesChangeReason = 'drag' | 'connect-key' | 'remove-press';
type CanvasSelectionChangeReason = CanvasSelectionReason; // 'item-press' | 'escape-key' | 'lasso' | 'imperative'
type CanvasViewportChangeReason = ViewportReason;
  // | 'wheel' | 'drag' | 'pinch' | 'zoom-key' | 'zoom-press' | 'fit-press' | 'focus-in' | 'find-in-page'
  // | 'imperative'                   // the fit a frame after mounting, or an agent's `setViewport`
// Each: reason, event, cancel()
type CanvasPositionsChangeDetails = ChangeDetails<CanvasPositionsChangeReason>;
type CanvasEdgesChangeDetails = ChangeDetails<CanvasEdgesChangeReason>;
type CanvasSelectionChangeDetails = ChangeDetails<CanvasSelectionChangeReason>;
type CanvasViewportChangeDetails = ChangeDetails<CanvasViewportChangeReason>;

interface CanvasProps extends TestableProps {
  nodes: CanvasNodeData[];
  positions?: Record<string, CanvasPoint>;
  defaultPositions?: Record<string, CanvasPoint>;
  onPositionsChange?: (positions, details: CanvasPositionsChangeDetails) => void;
  edges?: CanvasEdgeData[];
  defaultEdges?: CanvasEdgeData[];
  onEdgesChange?: (edges, details: CanvasEdgesChangeDetails) => void;
  selection?: string[];
  defaultSelection?: string[];
  onSelectionChange?: (selection, details: CanvasSelectionChangeDetails) => void;
  viewport?: CanvasViewport;          // with neither this nor defaultViewport, every node is fitted on mount
  defaultViewport?: CanvasViewport;
  onViewportChange?: (viewport, details: CanvasViewportChangeDetails) => void;
  instructions?: ReactNode;           // what screen readers hear about the keys (English by default)
  className?: string;
  ref?: Ref<HTMLDivElement>;          // the surface
}
```

Rules (spec §5.6): four triads, each `details.cancel()` vetoes (1–3), even the fit on mount; only
DS and DOM types (4); flat `Canvas` plus its types (5); `ref` on the surface, which takes the
gestures (6); `className` on the surface (7); styling keys on `data-slot` and the state attributes
above (8); test ids cascade from `{id}` (10).

The positions and edges unions list what the lab's senders send; the selection and viewport unions
are the kernel's. `imperative` is in `CanvasSelectionChangeReason` (an agent's `select`) and
`CanvasViewportChangeReason` (the component's own fit a frame after mounting, with neither
`viewport` nor `defaultViewport`, the Command precedent, R222, or an agent's `setViewport`). The
kernel api calls that would send it for positions and edges (`setPositions`, `addEdge`,
`removeEdge`) are not exposed and are not reported: the lab exports no `ref` handle or hook
returning the canvas api.

## Usage

```tsx
const [edges, setEdges] = useState(initialEdges);

<Canvas
  nodes={nodes}
  defaultPositions={positions}
  edges={edges}
  onEdgesChange={setEdges}
  data-testid='pipeline'
/>
```

## Differs from UI SDK

- Positions and selection are UI SDK's; `selected` is spelled `selection`, and the viewport is a
  triad too (UI SDK keeps it internal).
- Not copied: connecting a pair again announced "Connected …" while it disconnected (ours
  "Disconnected … from …."); an edge change from a connection reported reason `imperative` (ours
  `drag` / `connect-key`); `1` and `c` acted with Ctrl or ⌘ held; the wheel went through React's
  passive `onWheel`, so Ctrl+wheel also zoomed the page and the wheel scrolled it (ours listens
  non-passively and prevents both).
- Kept as in UI SDK: node descriptions and unlink names use node keys ("Connected to search",
  "Disconnect prompt from search"), not labels.
- Ours: the unlinks are `aria-hidden` (they stay out of the tab order, as in UI SDK). They sit in
  the nodes' `listbox`, which may hold only options (axe `aria-required-children`), and Delete on
  a node does the same from the keyboard.

## Migration

New widget: there is nothing in the DS to migrate from.
