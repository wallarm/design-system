import type { ComponentPropsWithRef, FC } from 'react';

import { SelectItemGroup } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export type SelectGroupProps = Omit<ComponentPropsWithRef<'div'>, 'className' | 'id'> &
  TestableProps;

/** A `role="group"` of options, named by its SelectGroupLabel. */
export const SelectGroup: FC<SelectGroupProps> = ({ 'data-testid': testIdProp, ...props }) => {
  const testId = useTestId('group', testIdProp);

  return <SelectItemGroup {...props} data-testid={testId} className={cn('flex flex-col gap-1')} />;
};

SelectGroup.displayName = 'SelectGroup';
