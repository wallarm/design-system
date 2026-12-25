import type { FC, PropsWithChildren } from 'react';

import { MenuItemIndicator } from '@wallarm-org/behaviors/react';

import { dropdownMenuItemIndicatorClassName } from '../../../components/DropdownMenu/classes';
import { useTestId } from '../../../utils/testId';

export type DropdownMenuItemIndicatorProps = PropsWithChildren;

/** Stays mounted; `data-state` fades and scales it out while its item is unchecked. */
export const DropdownMenuItemIndicator: FC<DropdownMenuItemIndicatorProps> = ({ children }) => {
  const testId = useTestId('item-indicator');

  return (
    <MenuItemIndicator
      data-testid={testId}
      className={dropdownMenuItemIndicatorClassName}
      hidden={false}
      aria-hidden='true'
    >
      {children}
    </MenuItemIndicator>
  );
};

DropdownMenuItemIndicator.displayName = 'DropdownMenuItemIndicator';
