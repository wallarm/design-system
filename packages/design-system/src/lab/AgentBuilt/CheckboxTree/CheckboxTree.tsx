import type { ComponentProps, ReactNode } from 'react';
import {
  type ChangeDetails,
  type TreeCheckReason,
  type TreeItemData,
  type TreeRow,
  visibleTreeRows,
} from '@wallarm-org/behaviors';
import { TreeRoot, useTreeState } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { checkboxTreeClasses } from './classes';

type TreeRootProps = ComponentProps<typeof TreeRoot>;

export interface CheckboxTreeProps
  extends Omit<
    TreeRootProps,
    | 'items'
    | 'children'
    | 'value'
    | 'defaultValue'
    | 'onValueChange'
    | 'multiple'
    | 'selectable'
    | 'checked'
    | 'defaultChecked'
    | 'onCheckedChange'
    | 'checkStrategy'
  > {
  /** The whole tree; pass the same array while the tree is the same. */
  items: readonly TreeItemData[];
  /** The checked leaf ids. */
  value?: string[] | undefined;
  /** The checked leaf ids at first, uncontrolled. */
  defaultValue?: string[] | undefined;
  /** Called before the checked leaves change; `details.cancel()` keeps the current value. */
  onValueChange?: ((value: string[], details: ChangeDetails<TreeCheckReason>) => void) | undefined;
  /** Renders each row that shows, usually a `CheckboxTreeItem`. */
  children: (row: TreeRow) => ReactNode;
}

function Rows({
  items,
  children,
}: {
  items: readonly TreeItemData[];
  children: (row: TreeRow) => ReactNode;
}) {
  const expanded = useTreeState(state => state.expanded) ?? [];
  return visibleTreeRows(items, expanded).map(children);
}

export function CheckboxTree({
  items,
  value,
  defaultValue,
  onValueChange,
  children,
  className,
  ...props
}: CheckboxTreeProps) {
  return (
    <TreeRoot
      {...props}
      items={items}
      checkStrategy='leaf'
      checked={value}
      defaultChecked={defaultValue}
      onCheckedChange={onValueChange}
      className={cn(checkboxTreeClasses, className)}
    >
      <Rows items={items}>{children}</Rows>
    </TreeRoot>
  );
}

CheckboxTree.displayName = 'CheckboxTree';
