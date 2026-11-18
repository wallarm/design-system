import { type FC, type HTMLAttributes, type Ref, useId } from 'react';
import type { VariantProps } from 'class-variance-authority';
import { MenuCheckboxItem } from '@wallarm-org/behaviors/react';
import { dropdownMenuItemVariants } from '../../components/DropdownMenu/classes';
import { Check } from '../../icons';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { DropdownMenuItemIndicator } from './DropdownMenuItemIndicator';

type DropdownMenuCheckboxItemVariantsProps = VariantProps<typeof dropdownMenuItemVariants>;

export interface DropdownMenuCheckboxItemProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'>,
    DropdownMenuCheckboxItemVariantsProps,
    TestableProps {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Optional — auto-generated via useId() if omitted */
  value?: string;
  disabled?: boolean;
  closeOnSelect?: boolean;
  /** Called on select, after the check changes (the DS passes it to Ark's item, which calls it with no argument). */
  onSelect?: () => void;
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
