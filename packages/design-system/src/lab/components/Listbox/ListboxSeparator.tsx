import type { ComponentPropsWithRef, FC } from 'react';

import { Slot } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface ListboxSeparatorProps extends ComponentPropsWithRef<'hr'>, TestableProps {
  asChild?: boolean;
}

/**
 * A rule between options (SelectSeparator). Decorative (`role="none"`): a listbox owns only
 * options and groups.
 */
export const ListboxSeparator: FC<ListboxSeparatorProps> = ({
  asChild = false,
  className,
  children,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('separator', ownTestId);
  const separator = {
    role: 'none',
    ...props,
    'data-slot': 'listbox-separator',
    'data-testid': testId,
    className: cn('mx-8 my-4 h-px border-none bg-border-primary', className),
  };

  return asChild ? <Slot {...separator}>{children}</Slot> : <hr {...separator} />;
};

ListboxSeparator.displayName = 'ListboxSeparator';
