import { isValidElement, type ReactNode, type Ref } from 'react';

import { Slot } from '@wallarm-org/behaviors/react';

/** A string prop of `child`, an element, when it has one. */
export const childProp = (child: ReactNode, name: string): string | undefined => {
  if (!isValidElement(child)) return undefined;
  const { props } = child;
  if (typeof props !== 'object' || props === null || !(name in props)) return undefined;
  const value: unknown = Reflect.get(props, name);
  return typeof value === 'string' ? value : undefined;
};

// Its own module, so HoverCard, Attribute, Breadcrumbs and FilterInput take it without the tooltip.
// Takes the trigger's props and renders the child with them, under the child's own `data-slot`
// (possibly none): an Ark trigger sets none, so a DS part used as the child
// (`file-upload-item-delete-trigger`) keeps its CSS and DOM hook, a DS Link gains none, and a
// component that sets its own (`avatar`) keeps it, as `mergeProps` skips an undefined value.
export const OwnSlot = ({
  child,
  ref,
  ...props
}: { child: ReactNode; ref?: Ref<unknown> } & Record<string, unknown>) => (
  <Slot {...props} ref={ref} data-slot={childProp(child, 'data-slot')}>
    {child}
  </Slot>
);
