import type { FC, PropsWithChildren } from 'react';
import { MenuItemIndicator } from '@wallarm-org/behaviors/react';
import { dropdownMenuItemIndicatorClassName } from '../../components/DropdownMenu/classes';
import { useTestId } from '../../utils/testId';

/** Shown only while its checkbox or radio item is checked. */
export const DropdownMenuItemIndicator: FC<PropsWithChildren> = ({ children }) => {
  const testId = useTestId('item-indicator');

  return (
    <MenuItemIndicator data-testid={testId} className={dropdownMenuItemIndicatorClassName}>
      {children}
    </MenuItemIndicator>
  );
};

DropdownMenuItemIndicator.displayName = 'DropdownMenuItemIndicator';
