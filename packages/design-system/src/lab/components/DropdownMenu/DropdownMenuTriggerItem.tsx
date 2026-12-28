import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { MenuTriggerItem } from '@wallarm-org/behaviors/react';

import { dropdownMenuItemVariants } from '../../../components/DropdownMenu/classes';
import { ChevronRight } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import type { DropdownMenuItemVariantsProps } from './DropdownMenuItem';

export interface DropdownMenuTriggerItemProps
  extends
    Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'id'>,
    DropdownMenuItemVariantsProps,
    TestableProps {
  children: ReactNode;
  asChild?: boolean;
  inset?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A submenu's opener, the first part inside a nested DropdownMenu: hover opens it after 200 ms,
 * ArrowRight, Enter and Space on the first item.
 */
export const DropdownMenuTriggerItem: FC<DropdownMenuTriggerItemProps> = ({
  variant = 'default',
  inset = false,
  children,
  className,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('trigger-item', testIdProp);

  return (
    <MenuTriggerItem
      {...rest}
      data-testid={testId}
      className={cn(dropdownMenuItemVariants({ variant, inset }), className)}
    >
      {children}

      <div className='ml-auto before:flex before:w-8 before:shrink-0 before:content-[""]'>
        <ChevronRight />
      </div>
    </MenuTriggerItem>
  );
};

DropdownMenuTriggerItem.displayName = 'DropdownMenuTriggerItem';
