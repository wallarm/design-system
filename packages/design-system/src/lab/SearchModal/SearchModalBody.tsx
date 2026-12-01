import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { searchModalBodyVariants } from '../../components/SearchModal/classes';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { commandParts } from './parts';

/** `id` is the kernel's (the input's `aria-controls`). */
export interface SearchModalBodyProps
  extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'id'>,
    TestableProps {
  children: ReactNode;
}

/** The listbox, labelled by the input. */
export function SearchModalBody({
  className,
  'data-testid': testIdProp,
  ...props
}: SearchModalBodyProps): ReactElement {
  const testId = useTestId('body', testIdProp);
  return (
    <commandParts.List
      {...props}
      data-testid={testId}
      className={cn(searchModalBodyVariants(), className)}
    />
  );
}

SearchModalBody.displayName = 'SearchModalBody';
