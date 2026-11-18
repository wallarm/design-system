import type { FC, HTMLAttributes, Ref } from 'react';
import { MenuRadioItemGroup } from '@wallarm-org/behaviors/react';
import { type TestableProps, useTestId } from '../../utils/testId';

export interface DropdownMenuRadioGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    TestableProps {
  value?: string;
  /** Called with the radio item chosen; re-choosing the checked one calls nothing. */
  onValueChange?: (value: string) => void;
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
