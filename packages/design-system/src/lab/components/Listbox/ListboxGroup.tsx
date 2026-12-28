import type { ComponentPropsWithRef, FC } from 'react';

import { ListboxGroup as GroupPart } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface ListboxGroupProps extends ComponentPropsWithRef<'div'>, TestableProps {
  asChild?: boolean;
}

/** A `role="group"` of options (SelectGroup), labelled by its ListboxGroupLabel. */
export const ListboxGroup: FC<ListboxGroupProps> = ({
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('group', ownTestId);

  return (
    <GroupPart {...props} data-testid={testId} className={cn('flex flex-col gap-1', className)} />
  );
};

ListboxGroup.displayName = 'ListboxGroup';
