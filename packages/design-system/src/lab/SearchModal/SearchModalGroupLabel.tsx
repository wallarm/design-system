import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { searchModalGroupLabelVariants } from '../../components/SearchModal/classes';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { commandParts } from './parts';

/** `id` is the kernel's (the group's `aria-labelledby`). */
export interface SearchModalGroupLabelProps
  extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'id'>,
    TestableProps {
  children: ReactNode;
}

/** The group's label. */
export function SearchModalGroupLabel({
  className,
  'data-testid': testIdProp,
  ...props
}: SearchModalGroupLabelProps): ReactElement {
  const testId = useTestId('group-label', testIdProp);
  return (
    <commandParts.GroupLabel
      {...props}
      data-testid={testId}
      className={cn(searchModalGroupLabelVariants(), className)}
    />
  );
}

SearchModalGroupLabel.displayName = 'SearchModalGroupLabel';
