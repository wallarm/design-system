import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../../../recipes';
import { treeClasses } from './classes';
import { ReorderTreeParts } from './parts';
import type { ReorderTreeRow } from './treeOps';

export interface ReorderTreeProps
  extends Omit<ComponentProps<typeof ReorderTreeParts.Root>, 'children'> {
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
  keyHint = 'Alt and arrow keys move the focused row: up and down among its siblings, right into the folder above, left out of its folder.',
  ...props
}: ReorderTreeProps) {
  return (
    <ReorderTreeParts.Root {...props} className={cn(treeClasses, className)}>
      <ReorderTreeParts.Hint>{keyHint}</ReorderTreeParts.Hint>
      <Rows>{children}</Rows>
    </ReorderTreeParts.Root>
  );
}
