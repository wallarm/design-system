import { Children, type ComponentProps, isValidElement, type ReactNode } from 'react';

import { cn } from '../../../recipes';
import { sortableListClasses } from './classes';
import { SortableListParts } from './parts';

export type SortableListProps = ComponentProps<typeof SortableListParts.Root> & {
  /** What screen readers hear about the keys; translate it with the page. */
  keyHint?: string;
};

const childValue = (child: ReactNode) =>
  isValidElement<{ value?: unknown }>(child) && typeof child.props.value === 'string'
    ? child.props.value
    : undefined;

// Renders the items in the list's order, so `defaultValue` reorders items the consumer maps once.
function Ordered({ children }: { children: ReactNode }) {
  const order = SortableListParts.useRoot(state => state.draft?.order ?? state.value) ?? [];
  const rank = (child: ReactNode) => {
    const at = order.indexOf(childValue(child) ?? '');
    return at === -1 ? order.length : at;
  };
  return <>{Children.toArray(children).sort((a, b) => rank(a) - rank(b))}</>;
}

export function SortableList({
  className,
  children,
  keyHint = 'Press Space to pick up an item, the arrow keys to move it, and Space to drop it. Escape puts it back.',
  ...props
}: SortableListProps) {
  return (
    <SortableListParts.Root {...props} className={cn(sortableListClasses, className)}>
      <SortableListParts.Description>{keyHint}</SortableListParts.Description>
      <Ordered>{children}</Ordered>
    </SortableListParts.Root>
  );
}
