import type { ComponentProps } from 'react';
import { TestIdProvider, TreeItem, TreeRow, useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { checkboxTreeItemClasses, checkboxTreeRowClasses } from './classes';

export type CheckboxTreeItemProps = ComponentProps<typeof TreeItem>;

/** One row of the tree: a `treeitem` holding its toggle, checkbox and label. */
export function CheckboxTreeItem({ className, children, ...props }: CheckboxTreeItemProps) {
  const testId = useTestId(`item-${props.value}`);
  return (
    <TreeItem data-testid={testId} {...props} className={cn(checkboxTreeItemClasses, className)}>
      <TestIdProvider value={testId}>
        <TreeRow className={checkboxTreeRowClasses}>{children}</TreeRow>
      </TestIdProvider>
    </TreeItem>
  );
}

CheckboxTreeItem.displayName = 'CheckboxTreeItem';
