import type { FC, HTMLAttributes, Ref } from 'react';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { MenuRadioItemGroup } from '@wallarm-org/behaviors/react';
import { type TestableProps, useTestId } from '../../../utils/testId';

export type DropdownMenuRadioGroupValueChangeReason = 'item-press';
export type DropdownMenuRadioGroupValueChangeDetails =
  ChangeDetails<DropdownMenuRadioGroupValueChangeReason>;

// `defaultValue` omitted: the native one (string | number | string[]) doesn't fit the group's, and
// the DS group has none either.
export interface DropdownMenuRadioGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    TestableProps {
  value?: string;
  /**
   * Called before the change; `details.cancel()` keeps the current value. Re-choosing the checked
   * item calls nothing.
   */
  onValueChange?: (value: string, details: DropdownMenuRadioGroupValueChangeDetails) => void;
  ref?: Ref<HTMLDivElement>;
}

/** A `role="group"` of DropdownMenuRadioItems, one of them checked. */
export const DropdownMenuRadioGroup: FC<DropdownMenuRadioGroupProps> = ({
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('radio-group', testIdProp);

  return <MenuRadioItemGroup {...props} data-testid={testId} />;
};

DropdownMenuRadioGroup.displayName = 'DropdownMenuRadioGroup';
