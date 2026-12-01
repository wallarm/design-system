import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { commandParts } from './parts';

export interface SearchModalGroupProps extends ComponentPropsWithRef<'div'>, TestableProps {
  children: ReactNode;
}

/** A `role="group"`, labelled by its `SearchModalGroupLabel` while one is mounted. */
export function SearchModalGroup({
  className,
  'data-testid': testIdProp,
  ...props
}: SearchModalGroupProps): ReactElement {
  const testId = useTestId('group', testIdProp);
  return (
    <commandParts.Group
      {...props}
      data-testid={testId}
      className={cn('[&:not(:first-child)]:mt-4', className)}
    />
  );
}

SearchModalGroup.displayName = 'SearchModalGroup';
