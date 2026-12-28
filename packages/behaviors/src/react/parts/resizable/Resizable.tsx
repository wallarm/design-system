// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { resizable } from '../../../primitives/resizable/resizablePrimitive';
import { createParts } from '../../createParts';

const parts = createParts(resizable, { root: 'div', panel: 'div', handle: 'div' });

/**
 * Unstyled Resizable parts on the behaviors kernel; published from `./react` as `ResizableRoot`
 * (the group: holds the layout, a flex row or column), `ResizablePanel` (one panel; `id`,
 * `defaultSize`, `minSize`, `maxSize`, `collapsible`, `collapsedSize`, `disabled`) and
 * `ResizableHandle` (the `role="separator"` between two panels).
 * @stable
 */
export const { Root, Panel, Handle } = parts;
/**
 * `select(state, api)` of the enclosing Resizable Root (e.g. its `layout` and `ids`).
 * @stable
 */
export const useResizableState = parts.useRoot;
