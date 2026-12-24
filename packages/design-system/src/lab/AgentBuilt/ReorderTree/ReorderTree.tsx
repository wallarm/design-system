import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../recipes';
import { treeClasses } from './classes';
import { ReorderTreeParts } from './parts';
import type { ReorderTreeRow } from './treeOps';

export interface ReorderTreeProps extends Omit<
  ComponentProps<typeof ReorderTreeParts.Root>,
  'children'
> {
  /** Renders the rows that show, in order: one `ReorderTreeItem` each. */
  children: (rows: ReorderTreeRow[]) => ReactNode;
  /** Read with the tree, how to move a row from the keyboard. */
  keyHint?: string;
}

function Rows({ children }: { children: ReorderTreeProps['children'] }) {
  const rows = ReorderTreeParts.useRoot(state => state.rows) ?? [];
  return children(rows);
}

export function ReorderTree({
  className,
  children,
  keyHint = 'Space or Enter picks up the focused row with everything in it. Up and Down move it, Left and Right change its level, Space or Enter drops it and Escape puts it back.',
  ...props
}: ReorderTreeProps) {
  return (
    <ReorderTreeParts.Root {...props} className={cn(treeClasses, className)}>
      <ReorderTreeParts.Hint>{keyHint}</ReorderTreeParts.Hint>
      <Rows>{children}</Rows>
    </ReorderTreeParts.Root>
  );
}
