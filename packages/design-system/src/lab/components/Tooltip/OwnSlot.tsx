import type { ReactElement, Ref } from 'react';
import { Slot } from '@wallarm-org/behaviors/react';

// Its own module, so HoverCard, Attribute, Breadcrumbs and FilterInput take it without the tooltip.
export type SlotChild = ReactElement<{ 'data-slot'?: string; type?: string }>;

// Takes the trigger's props and renders the child with them, under the child's own `data-slot`
// (possibly none): an Ark trigger sets none, so a DS part used as the child
// (`file-upload-item-delete-trigger`) keeps its CSS and DOM hook, a DS Link gains none, and a
// component that sets its own (`avatar`) keeps it, as `mergeProps` skips an undefined value.
export const OwnSlot = ({
  child,
  ref,
  ...props
}: { child: SlotChild; ref?: Ref<unknown> } & Record<string, unknown>) => (
  <Slot {...props} ref={ref} data-slot={child.props['data-slot']}>
    {child}
  </Slot>
);
