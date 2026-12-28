import type { ComponentProps } from 'react';

import {
  type PopoverApi,
  type PopoverOptions,
  type PopoverState,
  type Primitive,
  popover,
} from '@wallarm-org/behaviors';
import {
  createParts,
  type LayerParent,
  LayerParentContext,
  type Parts,
  type PartsRoot,
  useLayerParent,
} from '@wallarm-org/behaviors/react';

// The kernel popover under the Calendar's own slots (`calendar-trigger`, `calendar-positioner`, `calendar-content`), as
// Ark's date picker has its own positioner and content parts.
const elements = {
  root: null,
  trigger: { as: 'button', slot: 'calendar-trigger' },
  positioner: { as: 'div', slot: 'calendar-positioner' },
  content: { as: 'div', slot: 'calendar-content' },
  title: 'h2',
  description: 'p',
  close: 'button',
} as const;
// Annotated: the inferred type names the kernel's unexported `OverlayState`.
type Slots =
  typeof popover extends Primitive<PopoverOptions, PopoverState, PopoverApi, infer S> ? S : never;
const parts: Parts<PopoverOptions, typeof elements, Slots, PopoverApi> &
  PartsRoot<PopoverState, PopoverApi> = createParts(popover, elements);

export const { Root: PopoverRoot, Trigger: PopoverTrigger, Positioner: PopoverPositioner } = parts;
export const usePopoverState: PartsRoot<PopoverState, PopoverApi>['useRoot'] = parts.useRoot;

type ContentProps = Omit<ComponentProps<typeof parts.Content>, 'parentLayer'>;

const ownLayer = (_state: unknown, api: { layer: LayerParent }) => api.layer;

/** The dialog; a popover or tooltip opened inside it nests in its layer (kernel `PopoverContent`). */
export function PopoverContent(props: ContentProps) {
  const parent = useLayerParent();
  const layer = parts.useRoot(ownLayer);
  return (
    <LayerParentContext value={layer ?? parent}>
      <parts.Content {...props} parentLayer={parent} />
    </LayerParentContext>
  );
}
