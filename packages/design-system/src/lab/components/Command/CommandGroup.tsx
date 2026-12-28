import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { commandParts } from './parts';

export interface CommandGroupProps extends ComponentPropsWithRef<'div'>, TestableProps {
  children: ReactNode;
}

/** A `role="group"`, labelled by its `CommandGroupLabel` while one is mounted. */
export function CommandGroup({
  className,
  'data-testid': testIdProp,
  ...props
}: CommandGroupProps): ReactElement {
  const testId = useTestId('group', testIdProp);
  return (
    <commandParts.Group
      {...props}
      data-testid={testId}
      className={cn('[&:not(:first-child)]:mt-4', className)}
    />
  );
}

CommandGroup.displayName = 'CommandGroup';
