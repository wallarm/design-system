import { type FC, type HTMLAttributes, type Ref, useId } from 'react';
import type { VariantProps } from 'class-variance-authority';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { MenuCheckboxItem } from '@wallarm-org/behaviors/react';
import { dropdownMenuItemVariants } from '../../components/DropdownMenu/classes';
import { Check } from '../../icons';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import type { DropdownMenuItemSelectDetails } from './DropdownMenuItem';
import { DropdownMenuItemIndicator } from './DropdownMenuItemIndicator';

export type DropdownMenuCheckboxItemCheckedChangeReason = 'item-press';
/** Its own details, not `onSelect`'s: the parent owns `checked`, so `cancel()` vetoes nothing. */
export type DropdownMenuCheckboxItemCheckedChangeDetails =
  ChangeDetails<DropdownMenuCheckboxItemCheckedChangeReason>;

type DropdownMenuCheckboxItemVariantsProps = VariantProps<typeof dropdownMenuItemVariants>;

export interface DropdownMenuCheckboxItemProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'>,
    DropdownMenuCheckboxItemVariantsProps,
    TestableProps {
  checked: boolean;
  onCheckedChange?: (
    checked: boolean,
    details: DropdownMenuCheckboxItemCheckedChangeDetails,
  ) => void;
  /** Optional — auto-generated via useId() if omitted */
  value?: string;
  disabled?: boolean;
  closeOnSelect?: boolean;
  /** Called on select, after the check changes; `details.cancel()` keeps the menu open. */
  onSelect?: (details: DropdownMenuItemSelectDetails) => void;
  ref?: Ref<HTMLDivElement>;
}

/** A `menuitemcheckbox`; selecting it toggles `checked` and keeps the menu open by default. */
export const DropdownMenuCheckboxItem: FC<DropdownMenuCheckboxItemProps> = ({
  children,
  value,
  variant = 'default',
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const autoId = useId();
  const testId = useTestId('checkbox-item', testIdProp);

  return (
    <MenuCheckboxItem
      {...props}
      value={value ?? autoId}
      data-testid={testId}
      className={cn(dropdownMenuItemVariants({ variant }), className)}
    >
      {children}
      <DropdownMenuItemIndicator>
        <Check />
      </DropdownMenuItemIndicator>
    </MenuCheckboxItem>
  );
};

DropdownMenuCheckboxItem.displayName = 'DropdownMenuCheckboxItem';
