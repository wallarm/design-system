// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Canvas, type CanvasEdgeData, type CanvasNodeData } from './index';

const DESCRIPTION = [
  'The lab Canvas: a node editor on the behaviors `canvas` primitive, replicating UI SDK’s `canvas.tsx` experiment (behavior as UI SDK 220c1a0). New widget, no DS counterpart; the layout is UI SDK’s, the colors DS tokens.',
  'The wheel pans, Ctrl or ⌘ with the wheel zooms at the pointer, a drag on empty space pans and clears the selection, and the canvas fits every node a frame after it mounts. A click selects a node, Shift, Ctrl or ⌘ adds or removes it, and Shift with a drag on empty space draws a lasso that selects what it touches when it lifts. Dragging a node moves it, or the whole selection when it is selected, on an 8 px grid; Escape mid-drag puts it back. A drag from an output port snaps within 28 px to another node’s input and connects there; the × at an edge’s middle removes it.',
  'The nodes are one tab stop: arrows go to the nearest node on screen, Space selects, Alt with an arrow moves the selection 8 px (Shift 80), C starts a connection (arrows choose a port, Enter connects, a connected pair disconnects), Delete disconnects the node, `+`, `-`, `0` and `1` zoom, reset and fit. Screen readers hear the moves, the selection, the connections and the zoom.',
  'The control row (zoom out, zoom level, zoom in, fit) is three plain buttons drawn like a ghost `Button` with DS icons, each a tab stop, as in UI SDK.',
  'Parity with UI SDK (a Playwright probe of 54 steps: pan, zoom, the control row, select, move, lasso, connect, unlink, keys, Tab order): 53 match, with nothing skipped; the other is the disconnect message below.',
  'Not copied from UI SDK: connecting a pair again announced “Connected …” while it disconnected (ours says “Disconnected … from ….”); an edge change from a connection reported reason `imperative` (ours `drag` or `connect-key`); 1 and C acted with Ctrl or ⌘ held (⌘C started a connection); its wheel handler is React’s passive `onWheel`, so it can’t stop Ctrl+wheel zooming the page or the wheel scrolling the page while it pans and zooms the canvas (ours listens non-passively and prevents both).',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/Canvas',
  component: Canvas,
  parameters: {
    layout: 'padded',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Canvas>;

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

/** UI SDK's canvas.tsx: five nodes of an answer pipeline, four edges, the control row. */
export const NodeEditor: StoryFn<typeof meta> = () => (
  <Canvas
    nodes={nodes}
    defaultPositions={positions}
    defaultEdges={edges}
    data-testid='canvas'
    className='max-w-1200'
  />
);
