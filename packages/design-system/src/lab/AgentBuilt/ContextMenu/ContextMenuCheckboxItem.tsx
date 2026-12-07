import type { ComponentProps } from 'react';
import { MenuCheckboxItem, MenuItemIndicator, useTestId } from '@wallarm-org/behaviors/react';
import { Check } from '../../../icons';
import { cn } from '../../../recipes';
import { indicatorClasses, itemClasses } from './classes';

export type ContextMenuCheckboxItemProps = ComponentProps<typeof MenuCheckboxItem>;

/** A checkable row; its check mark shows while checked. Stays open on select by default. */
export function ContextMenuCheckboxItem({
  className,
  children,
  ...props
}: ContextMenuCheckboxItemProps) {
  const testId = useTestId(`checkbox-item-${props.value}`);
  return (
    <MenuCheckboxItem data-testid={testId} {...props} className={cn(itemClasses, className)}>
      {children}
      <MenuItemIndicator
        data-testid={testId && `${testId}--indicator`}
        className={indicatorClasses}
      >
        <Check />
      </MenuItemIndicator>
    </MenuCheckboxItem>
  );
}
ContextMenuCheckboxItem.displayName = 'ContextMenuCheckboxItem';
