import { type FC, useState } from 'react';

import {
  TREE_BASE_PADDING,
  useTreeDepth,
  useTreeGap,
  useTreeIndent,
} from '../../../components/Tree/TreeContext';
import type { TreeItemProps } from '../../../components/Tree/TreeItem';
import { TreeItemProvider } from '../../../components/Tree/TreeItemContext';
import { useTestId } from '../../../utils/testId';
import { ContentIdContext, ItemParts } from './parts';

export type { TreeItemProps };

/**
 * DS `TreeItem`; a `collapsible` one is a Collapsible root (its header's button the trigger, its
 * content the panel). The DS item context stays, so the DS `TreeItemIcon` draws the chevron.
 */
export const TreeItem: FC<TreeItemProps> = ({
  ref,
  children,
  collapsible = false,
  open: controlledOpen,
  defaultOpen = true,
  onOpenChange,
  style,
  ...props
}) => {
  const depth = useTreeDepth();
  const indent = useTreeIndent();
  const gap = useTreeGap();
  const testId = useTestId('item');
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  // A consumer `id` on the content, which the panel takes through `ids`.
  const [contentId, setContentId] = useState<string>();
  const isOpen = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const toggle = () => setOpen(!isOpen);

  const paddingLeft = depth === 1 ? TREE_BASE_PADDING + indent : indent;
  const itemGap = collapsible && gap ? gap / 2 : undefined;
  // The DS order: the consumer's props after the derived test id.
  const itemProps = {
    ref,
    'data-testid': testId,
    style: { paddingLeft, gap: itemGap, ...style },
    ...props,
  };

  return (
    <TreeItemProvider value={{ collapsible, open: isOpen, toggle }}>
      {collapsible ? (
        <ItemParts.Root
          {...itemProps}
          ids={contentId === undefined ? undefined : { panel: () => contentId }}
          open={isOpen}
          onOpenChange={setOpen}
        >
          <ContentIdContext.Provider value={setContentId}>{children}</ContentIdContext.Provider>
        </ItemParts.Root>
      ) : (
        <div {...itemProps} data-slot='tree-item'>
          {children}
        </div>
      )}
    </TreeItemProvider>
  );
};

TreeItem.displayName = 'TreeItem';
