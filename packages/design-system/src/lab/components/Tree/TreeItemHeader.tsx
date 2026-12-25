import type { FC } from 'react';

import { useTreeItemContext } from '../../../components/Tree/TreeItemContext';
import type { TreeItemHeaderProps } from '../../../components/Tree/TreeItemHeader';
import { TreeItemIcon } from '../../../components/Tree/TreeItemIcon';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { ItemParts } from './parts';

export type { TreeItemHeaderProps };

/** DS `TreeItemHeader`; in a collapsible item its button is the Collapsible trigger. */
export const TreeItemHeader: FC<TreeItemHeaderProps> = ({
  ref,
  children,
  icon,
  action,
  className,
  ...props
}) => {
  const { collapsible, open } = useTreeItemContext();
  const testId = useTestId('header');
  const actionTestId = useTestId('action');

  if (collapsible) {
    return (
      <div
        ref={ref}
        data-slot='tree-item-header'
        data-testid={testId}
        data-state={open ? 'open' : 'closed'}
        className={cn(
          'group/trigger relative flex w-full min-w-0 items-center pt-2 pb-4',
          className,
        )}
        {...props}
      >
        <ItemParts.Trigger
          className={cn(
            'flex min-w-0 flex-1 cursor-pointer items-center text-left transition-colors hover:bg-states-primary-hover active:bg-states-primary-pressed',
            'before:absolute before:inset-y-0 before:right-0 before:left-0',
          )}
        >
          <TreeItemIcon icon={icon} />
          <div className='min-w-0 flex-1'>{children}</div>
        </ItemParts.Trigger>
        {action && (
          <div
            className='relative ml-2 shrink-0'
            data-slot='tree-item-action'
            data-testid={actionTestId}
          >
            {action}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      data-slot='tree-item-header'
      data-testid={testId}
      className={cn('group relative flex w-full items-start justify-between pt-2 pb-4', className)}
      {...props}
    >
      <TreeItemIcon icon={icon} />
      <div className='min-w-0 flex-1'>{children}</div>
      {action && (
        <div className='ml-2 shrink-0' data-slot='tree-item-action' data-testid={actionTestId}>
          {action}
        </div>
      )}
    </div>
  );
};

TreeItemHeader.displayName = 'TreeItemHeader';
