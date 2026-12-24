import type { FC, HTMLAttributes, Ref } from 'react';

import { MenuItemGroup } from '@wallarm-org/behaviors/react';

import { useTestId } from '../../../utils/testId';

export type DropdownMenuGroupProps = HTMLAttributes<HTMLDivElement> & {
  ref?: Ref<HTMLDivElement>;
};

/** A `role="group"` of items. */
export const DropdownMenuGroup: FC<DropdownMenuGroupProps> = props => {
  const testId = useTestId('group');

  return <MenuItemGroup {...props} data-testid={testId} />;
};

DropdownMenuGroup.displayName = 'DropdownMenuGroup';
