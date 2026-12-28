import { type FC, useContext, useLayoutEffect } from 'react';

import type { TreeItemContentProps } from '../../../components/Tree/TreeItemContent';
import { useTreeItemContext } from '../../../components/Tree/TreeItemContext';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { COLLAPSE_CLASSES, COLLAPSE_MOTION, collapseRows } from '../../lib/collapse';
import { ContentIdContext, ItemParts } from './parts';

export type { TreeItemContentProps };

/**
 * DS `TreeItemContent`; in a collapsible item it is the Collapsible panel, kept mounted and
 * `hidden` once closed, so Tab skips its links (the DS left them in the tab order).
 */
export const TreeItemContent: FC<TreeItemContentProps> = ({
  ref,
  children,
  className,
  id,
  ...props
}) => {
  const { collapsible, open } = useTreeItemContext();
  const testId = useTestId('content');
  // A collapsible item's panel takes a consumer `id` through its root's `ids`.
  const setContentId = useContext(ContentIdContext);
  useLayoutEffect(() => {
    if (!collapsible || !setContentId) return;
    setContentId(id);
    return () => setContentId(undefined);
  }, [collapsible, id, setContentId]);

  if (!collapsible) {
    return (
      <div
        ref={ref}
        id={id}
        data-slot='tree-item-content'
        data-testid={testId}
        className={className}
        {...props}
      >
        {children}
      </div>
    );
  }

  return (
    <ItemParts.Panel
      {...props}
      ref={ref}
      keepMounted
      data-testid={testId}
      data-state={open ? 'open' : 'closed'}
      className={cn(COLLAPSE_CLASSES, collapseRows(open), COLLAPSE_MOTION, className)}
    >
      <div className='overflow-hidden'>{children}</div>
    </ItemParts.Panel>
  );
};

TreeItemContent.displayName = 'TreeItemContent';
