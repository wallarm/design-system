import type { ComponentProps } from 'react';

import { type ListItemProps, TriggerMenuList } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { menuItemClasses, menuListClasses } from './classes';

export type FilterBuilderMenuListProps = ComponentProps<typeof TriggerMenuList>;

/** The current step's options: the fields, then an operator, then a value. */
export function FilterBuilderMenuList({
  itemProps,
  className,
  ...props
}: FilterBuilderMenuListProps) {
  const styledItemProps: ListItemProps = entry => {
    const own = itemProps?.(entry);
    const ownClass = own?.className;
    return {
      ...own,
      className: cn(menuItemClasses, typeof ownClass === 'string' ? ownClass : undefined),
    };
  };
  return (
    <TriggerMenuList
      {...props}
      className={cn(menuListClasses, className)}
      itemProps={styledItemProps}
    />
  );
}
