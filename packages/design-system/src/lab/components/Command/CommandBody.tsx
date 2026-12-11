import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { commandBodyVariants } from '../../../components/Command/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { commandParts } from './parts';

/** `id` is the kernel's (the input's `aria-controls`). */
export interface CommandBodyProps
  extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'id'>,
    TestableProps {
  children: ReactNode;
}

/** The listbox, labelled by the input. */
export function CommandBody({
  className,
  'data-testid': testIdProp,
  ...props
}: CommandBodyProps): ReactElement {
  const testId = useTestId('body', testIdProp);
  return (
    <commandParts.List
      {...props}
      data-testid={testId}
      className={cn(commandBodyVariants(), className)}
    />
  );
}

CommandBody.displayName = 'CommandBody';
