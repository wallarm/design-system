import type { FC, HTMLAttributes, Ref } from 'react';

import { MenuRadioItem } from '@wallarm-org/behaviors/react';
import type { VariantProps } from 'class-variance-authority';

import { dropdownMenuItemVariants } from '../../../components/DropdownMenu/classes';
import { Check } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import type { DropdownMenuItemSelectDetails } from './DropdownMenuItem';
import { DropdownMenuItemIndicator } from './DropdownMenuItemIndicator';

type DropdownMenuRadioItemVariantsProps = VariantProps<typeof dropdownMenuItemVariants>;

export interface DropdownMenuRadioItemProps
  extends
    Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'>,
    DropdownMenuRadioItemVariantsProps,
    TestableProps {
  /** Required — identifies this radio within the group */
  value: string;
  disabled?: boolean;
  closeOnSelect?: boolean;
  /** Called on select, after the check changes; `details.cancel()` keeps the menu open. */
  onSelect?: (details: DropdownMenuItemSelectDetails) => void;
  ref?: Ref<HTMLDivElement>;
}

/** A `menuitemradio`, checked while its group's value is its own; keeps the menu open by default. */
export const DropdownMenuRadioItem: FC<DropdownMenuRadioItemProps> = ({
  children,
  onSelect,
  variant = 'default',
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('radio-item', testIdProp);

  return (
    <MenuRadioItem
      {...props}
      // DS (Ark): a Promise from onSelect is not awaited, so the menu closes and no item goes pending.
      onSelect={
        onSelect &&
        (details => {
          onSelect(details);
        })
      }
      data-testid={testId}
      className={cn(
        dropdownMenuItemVariants({ variant }),
        // Same selected fill as SelectOption, so a picked value reads alike in both menus.
        'data-[state=checked]:bg-states-primary-active',
        className,
      )}
    >
      {children}
      <DropdownMenuItemIndicator>
        <Check />
      </DropdownMenuItemIndicator>
    </MenuRadioItem>
  );
};

DropdownMenuRadioItem.displayName = 'DropdownMenuRadioItem';
