import type { ComponentPropsWithRef, FC } from 'react';

import { SelectItemGroupLabel } from '@wallarm-org/behaviors/react';

import { dropdownMenuLabelVariants } from '../../../components/DropdownMenu/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export type SelectGroupLabelProps = Omit<ComponentPropsWithRef<'div'>, 'className' | 'id'> &
  TestableProps;

/** The name of the enclosing SelectGroup. */
export const SelectGroupLabel: FC<SelectGroupLabelProps> = ({
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('group-label', testIdProp);

  return (
    <SelectItemGroupLabel
      {...props}
      data-testid={testId}
      className={cn(dropdownMenuLabelVariants({ inset: false }))}
    />
  );
};

SelectGroupLabel.displayName = 'SelectGroupLabel';
