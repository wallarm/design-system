import { type FC, type HTMLAttributes, type Ref, useId } from 'react';

import type { ChangeDetails } from '@wallarm-org/behaviors';
import { MenuItem } from '@wallarm-org/behaviors/react';
import type { VariantProps } from 'class-variance-authority';

import { dropdownMenuItemVariants } from '../../../components/DropdownMenu/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

/** `details.cancel()` keeps the menu open. */
export type DropdownMenuItemSelectDetails = ChangeDetails<'item-press'>;

export type DropdownMenuItemVariantsProps = VariantProps<typeof dropdownMenuItemVariants>;

export interface DropdownMenuItemProps
  extends
    Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'>,
    DropdownMenuItemVariantsProps,
    TestableProps {
  inset?: boolean;
  disabled?: boolean;
  onSelect?: (details: DropdownMenuItemSelectDetails) => void;
  /** Explicit value for programmatic highlighting via highlightedValue */
  value?: string;
  ref?: Ref<HTMLDivElement>;
}

/** A `menuitem`; selecting it calls `onSelect` and closes the menu (unless `closeOnSelect` is false). */
export const DropdownMenuItem: FC<DropdownMenuItemProps> = ({
  inset = false,
  variant = 'default',
  onSelect,
  disabled,
  value,
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const autoId = useId();
  const testId = useTestId('item', testIdProp);

  return (
    <MenuItem
      {...props}
      value={value ?? autoId}
      disabled={disabled}
      // DS (Ark): a Promise from onSelect is not awaited, so the menu closes and no item goes pending.
      onSelect={
        onSelect &&
        (details => {
          onSelect(details);
        })
      }
      data-testid={testId}
      className={cn(dropdownMenuItemVariants({ variant, inset }), className)}
    />
  );
};

DropdownMenuItem.displayName = 'DropdownMenuItem';
