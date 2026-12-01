import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { commandParts } from './parts';

export interface SearchModalEmptyProps extends ComponentPropsWithRef<'div'>, TestableProps {
  children: ReactNode;
}

/** What the body shows when nothing matches. */
export function SearchModalEmpty({
  className,
  'data-testid': testIdProp,
  ...props
}: SearchModalEmptyProps): ReactElement {
  const testId = useTestId('empty', testIdProp);
  return (
    <commandParts.Empty {...props} data-testid={testId} className={cn('px-8 py-8', className)} />
  );
}

SearchModalEmpty.displayName = 'SearchModalEmpty';
