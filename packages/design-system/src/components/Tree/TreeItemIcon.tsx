import type { FC, ReactNode } from 'react';

import { ChevronDown } from '../../icons';
import { cn } from '../../utils/cn';
import { useTreeItemContext } from './TreeItemContext';

const ICON_LEFT = -16;

export interface TreeItemIconProps {
  icon?: ReactNode;
}

export const TreeItemIcon: FC<TreeItemIconProps> = ({ icon }) => {
  const { collapsible } = useTreeItemContext();

  if (!collapsible && !icon) return null;

  if (!collapsible && icon) {
    return (
      <div
        className='absolute top-0 flex -translate-x-1/2 items-center justify-center bg-bg-page-bg p-2 text-text-secondary'
        style={{ left: ICON_LEFT }}
        data-slot='tree-item-icon'
      >
        {icon}
      </div>
    );
  }

  return (
    <div
      className='absolute top-0 flex -translate-x-1/2 items-center justify-center bg-bg-page-bg p-2'
      style={{ left: ICON_LEFT }}
      data-slot='tree-item-icon'
    >
      {icon && (
        <span className='inline-flex text-text-secondary transition-opacity duration-hover ease-out group-focus-within/trigger:opacity-0 group-hover/trigger:opacity-0'>
          {icon}
        </span>
      )}

      <span
        className={cn(
          'inline-flex transition-opacity duration-hover ease-out',
          icon &&
            'absolute inset-0 items-center justify-center opacity-0 group-focus-within/trigger:opacity-100 group-hover/trigger:opacity-100',
        )}
        data-slot='tree-item-chevron'
      >
        <ChevronDown
          size='md'
          className='text-text-secondary transition-[rotate] duration-panel ease-panel group-data-[state=closed]/trigger:-rotate-90 motion-reduce:transition-none'
        />
      </span>
    </div>
  );
};

TreeItemIcon.displayName = 'TreeItemIcon';
