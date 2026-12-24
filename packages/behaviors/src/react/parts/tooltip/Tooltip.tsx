import type { ComponentProps } from 'react';

import { tooltip } from '../../../primitives/tooltip/tooltipPrimitive';
import { createParts } from '../../createParts';
import { useLayerParent } from '../../LayerParentContext';

const parts = createParts(tooltip, {
  root: null,
  trigger: 'button',
  positioner: 'div',
  content: 'div',
});

/**
 * Unstyled Tooltip parts on the behaviors kernel; published from `./react` as `Tooltip<Part>` (see
 * `react/primitives.ts`). `Root` renders no element; put `Positioner` in a `Portal`.
 * @stable
 */
export const { Root, Trigger, Positioner } = parts;
/**
 * `select(state, api)` of the enclosing tooltip Root (e.g. its `open`).
 * @stable
 */
export const useTooltipState = parts.useRoot;

/** @experimental */
export type ContentProps = Omit<ComponentProps<typeof parts.Content>, 'parentLayer'>;

/**
 * The tooltip. Opened inside a popover, it nests in the popover's layer, so Escape closes it first.
 * @stable
 */
export function Content(props: ContentProps) {
  return <parts.Content {...props} parentLayer={useLayerParent()} />;
}

Content.displayName = 'TooltipContent';
