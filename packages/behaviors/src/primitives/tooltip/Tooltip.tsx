import type { ComponentProps } from 'react';
import { createParts } from '../../react/createParts';
import { useLayerParent } from '../../react/LayerParentContext';
import { tooltip } from './tooltipPrimitive';

const parts = createParts(tooltip, {
  root: null,
  trigger: 'button',
  positioner: 'div',
  content: 'div',
});

/**
 * Unstyled Tooltip parts on the behaviors kernel; published from `./react` as `Tooltip<Part>` (see
 * `react/primitives.ts`). `Root` renders no element; put `Positioner` in a `Portal`.
 */
export const { Root, Trigger, Positioner } = parts;
/** `select(state, api)` of the enclosing tooltip Root (e.g. its `open`). */
export const useTooltipState = parts.useRoot;

export type ContentProps = Omit<ComponentProps<typeof parts.Content>, 'parentLayer'>;

/** The tooltip. Opened inside a popover, it nests in the popover's layer, so Escape closes it first. */
export function Content(props: ContentProps) {
  return <parts.Content {...props} parentLayer={useLayerParent()} />;
}

Content.displayName = 'TooltipContent';
