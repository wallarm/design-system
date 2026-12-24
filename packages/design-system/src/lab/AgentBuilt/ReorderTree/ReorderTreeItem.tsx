import type { ComponentProps } from 'react';

import { TestIdProvider, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { itemClasses } from './classes';
import { ReorderTreeParts } from './parts';

export type ReorderTreeItemProps = ComponentProps<typeof ReorderTreeParts.Item>;

export function ReorderTreeItem({ className, children, ...props }: ReorderTreeItemProps) {
  const testId = useTestId(`item-${props.value}`);
  return (
    <ReorderTreeParts.Item data-testid={testId} {...props} className={cn(itemClasses, className)}>
      <TestIdProvider value={testId}>{children}</TestIdProvider>
    </ReorderTreeParts.Item>
  );
}
