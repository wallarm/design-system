import type { ComponentProps } from 'react';

import { hoverCard } from '../../../primitives/hoverCard/hoverCardPrimitive';
import { createParts } from '../../createParts';
import { type LayerParent, LayerParentContext, useLayerParent } from '../../LayerParentContext';

const parts = createParts(hoverCard, {
  root: null,
  trigger: 'button',
  positioner: 'div',
  content: 'div',
});

/**
 * Unstyled HoverCard parts on the behaviors kernel; published from `./react` as `HoverCard<Part>`
 * (see `react/primitives.ts`). `Root` renders no element; put `Positioner` in a `Portal`. The
 * trigger is usually a link: `<Trigger asChild><a href>…</a></Trigger>`.
 * @stable
 */
export const { Root, Trigger, Positioner } = parts;
/**
 * `select(state, api)` of the enclosing hover card Root (e.g. its `open`).
 * @stable
 */
export const useHoverCardState = parts.useRoot;

/** @experimental */
export type ContentProps = Omit<ComponentProps<typeof parts.Content>, 'parentLayer'>;

const ownLayer = (_state: unknown, api: { layer: LayerParent }) => api.layer;

/**
 * The card. A popover or tooltip opened from inside it nests in its layer.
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

Content.displayName = 'HoverCardContent';
