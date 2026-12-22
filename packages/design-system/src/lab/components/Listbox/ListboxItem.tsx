import type { ComponentPropsWithRef, FC } from 'react';
import { ListboxItem as ItemPart } from '@wallarm-org/behaviors/react';
import { dropdownMenuItemVariants } from '../../../components/DropdownMenu/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { ListboxItemContext } from './ListboxContext';

export interface ListboxItemProps
  extends Omit<ComponentPropsWithRef<'div'>, 'value'>,
    TestableProps {
  /** Its key in the listbox's value. */
  value: string;
  disabled?: boolean;
  /**
   * Its place in the Listbox's `items` (a window's row): sets `aria-posinset` and `aria-setsize`
   * (UI SDK `ListboxItem`).
   */
  index?: number;
  /** SelectOption's text colour and hover tint. Defaults to `default`. */
  variant?: 'default' | 'brand' | 'destructive';
  asChild?: boolean;
}

/** An option: a `role="option"`, which takes `ref` and every prop. Drawn like SelectOption. */
export const ListboxItem: FC<ListboxItemProps> = ({
  value,
  disabled = false,
  variant = 'default',
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('option', ownTestId);

  return (
    <ListboxItemContext value={{ value, disabled }}>
      <ItemPart
        {...props}
        value={value}
        disabled={disabled}
        data-testid={testId}
        className={cn(
          dropdownMenuItemVariants({ variant, inset: false }),
          'flex-wrap relative gap-y-0 gap-x-8 pr-32',
          // A right-side hint keeps the row on one line so it never lands under the indicator.
          'has-[>[data-slot=listbox-item-hint]]:flex-nowrap',
          'data-[state=checked]:bg-states-primary-active',
          className,
        )}
      />
    </ListboxItemContext>
  );
};

ListboxItem.displayName = 'ListboxItem';
