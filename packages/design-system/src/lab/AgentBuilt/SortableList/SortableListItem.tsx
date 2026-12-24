import type { ComponentProps } from 'react';

import { TestIdProvider, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { sortableListItemClasses } from './classes';
import { SortableListParts } from './parts';

export type SortableListItemProps = ComponentProps<typeof SortableListParts.Item>;

export function SortableListItem({ className, children, ...props }: SortableListItemProps) {
  const testId = useTestId(`item-${props.value}`);
  return (
    <SortableListParts.Item
      data-testid={testId}
      {...props}
      className={cn(sortableListItemClasses, className)}
    >
      <TestIdProvider value={testId}>{children}</TestIdProvider>
    </SortableListParts.Item>
  );
}
