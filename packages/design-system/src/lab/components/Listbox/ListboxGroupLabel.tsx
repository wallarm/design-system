import type { ComponentPropsWithRef, FC } from 'react';

import { ListboxGroupLabel as GroupLabelPart } from '@wallarm-org/behaviors/react';

import { dropdownMenuLabelVariants } from '../../../components/DropdownMenu/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface ListboxGroupLabelProps extends ComponentPropsWithRef<'div'>, TestableProps {
  asChild?: boolean;
}

/** The name of the enclosing ListboxGroup (SelectGroupLabel). */
export const ListboxGroupLabel: FC<ListboxGroupLabelProps> = ({
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('group-label', ownTestId);

  return (
    <GroupLabelPart
      {...props}
      data-testid={testId}
      className={cn(dropdownMenuLabelVariants({ inset: false }), className)}
    />
  );
};

ListboxGroupLabel.displayName = 'ListboxGroupLabel';
