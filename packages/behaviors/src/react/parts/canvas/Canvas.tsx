// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { type ComponentProps, createContext, useContext } from 'react';

import { devError } from '#dev';

import { canvas } from '../../../primitives/canvas/canvasPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(canvas, {
  root: 'div',
  world: 'div',
  node: 'div',
  port: 'span',
  edge: 'path',
  unlink: 'button',
  wire: 'path',
  lasso: 'div',
  controls: 'div',
  'zoom-in': 'button',
  'zoom-out': 'button',
  fit: 'button',
  zoom: 'span',
  instructions: 'div',
});

const NodeContext = createContext<string | null>(null);

/**
 * A node; its `Port`s take their key from it.
 * @stable
 */
function Node({ value, ...props }: ComponentProps<typeof parts.Node> & { value: string }) {
  return (
    <NodeContext value={value}>
      <parts.Node value={value} {...props} />
    </NodeContext>
  );
}
Node.displayName = 'CanvasNode';

/**
 * A node's input (`in`, on its left) or output (`out`, on its right) port.
 * @stable
 */
function Port({
  side,
  ...props
}: Omit<ComponentProps<typeof parts.Port>, 'value'> & { side: 'in' | 'out' }) {
  const node = useContext(NodeContext);
  if (!node) throw devError('WDS-B026', '[behaviors] CanvasPort must be used inside <CanvasNode>.');
  return <parts.Port value={`${node}:${side}`} {...props} />;
}
Port.displayName = 'CanvasPort';

/**
 * Unstyled Canvas parts on the behaviors kernel; published from `./react` as `Canvas<Part>`.
 * @stable
 */
export const {
  Root,
  World,
  Edge,
  Unlink,
  Wire,
  Lasso,
  Controls,
  ZoomIn,
  ZoomOut,
  Fit,
  Zoom,
  Instructions,
} = parts;
export { Node, Port };
/**
 * `select(state, api)` of the enclosing Canvas Root.
 * @experimental
 */
export const useCanvasState = parts.useRoot;
