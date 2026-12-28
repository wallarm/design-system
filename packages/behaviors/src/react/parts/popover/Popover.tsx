import type { ComponentProps } from 'react';

import { popover } from '../../../primitives/popover/popoverPrimitive';
import { createParts } from '../../createParts';
import { type LayerParent, LayerParentContext, useLayerParent } from '../../LayerParentContext';

const parts = createParts(popover, {
  root: null,
  trigger: 'button',
  positioner: 'div',
  content: 'div',
  title: 'h2',
  description: 'p',
  close: 'button',
});

/**
 * Unstyled Popover parts on the behaviors kernel; published from `./react` as `Popover<Part>` (see
 * `react/primitives.ts`). `Root` renders no element; put `Positioner` in a `Portal`.
 * @stable
 */
export const { Root, Trigger, Positioner, Close } = parts;
/**
 * The content's heading: names the content (`aria-labelledby`) while it renders.
 * @experimental
 */
export const Title = parts.Title;
/**
 * Text that describes the content (`aria-describedby`) while it renders.
 * @experimental
 */
export const Description = parts.Description;
/**
 * `select(state, api)` of the enclosing popover Root (e.g. its `open`).
 * @experimental
 */
export const usePopoverState = parts.useRoot;

/** @experimental */
export type ContentProps = Omit<ComponentProps<typeof parts.Content>, 'parentLayer'>;

const ownLayer = (_state: unknown, api: { layer: LayerParent }) => api.layer;

/**
 * The dialog. A popover or tooltip opened from inside it nests in its layer.
 * @stable
 */
export function Content(props: ContentProps) {
  const parent = useLayerParent();
  const layer = parts.useRoot(ownLayer);
  return (
    <LayerParentContext value={layer ?? parent}>
      <parts.Content {...props} parentLayer={parent} />
    </LayerParentContext>
  );
}

Content.displayName = 'PopoverContent';
