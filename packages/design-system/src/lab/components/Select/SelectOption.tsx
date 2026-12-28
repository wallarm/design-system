import type { ComponentPropsWithRef, FC } from 'react';

import { SelectItem } from '@wallarm-org/behaviors/react';
import type { VariantProps } from 'class-variance-authority';

import { dropdownMenuItemVariants } from '../../../components/DropdownMenu/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import type { SelectDataItem } from './collection';
import { SelectOptionContext } from './SelectContext';

export type SelectOptionProps = Omit<ComponentPropsWithRef<'div'>, 'className' | 'id'> &
  VariantProps<typeof dropdownMenuItemVariants> &
  TestableProps & {
    /** The collection item this option picks; disabled by the collection, as Ark's. */
    item: SelectDataItem;
    /**
     * Its place in the list's visible items (a window's row): sets `aria-posinset` and
     * `aria-setsize`, and the open list then walks its data, not the page (UI SDK `SelectItem`).
     */
    index?: number;
  };

/** A `role="option"`; a click or Enter picks it. The highlight stays when the pointer leaves. */
export const SelectOption: FC<SelectOptionProps> = ({
  item,
  variant = 'default',
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('option', testIdProp);

  return (
    <SelectOptionContext value={item.value}>
      <SelectItem
        {...props}
        value={item.value}
        data-testid={testId}
        className={cn(
          dropdownMenuItemVariants({ variant, inset: false }),
          'relative flex-wrap gap-x-8 gap-y-0 pr-32',
          // A right-side hint keeps the row on one line so it never lands under the indicator.
          'has-[>[data-slot=select-option-hint]]:flex-nowrap',
          'data-[state=checked]:bg-states-primary-active',
          'data-highlighted:bg-states-primary-hover',
        )}
      />
    </SelectOptionContext>
  );
};

SelectOption.displayName = 'SelectOption';
