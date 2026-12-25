import type { ComponentPropsWithoutRef, FC, Ref } from 'react';

import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';

export interface ActionBarActionsProps extends ComponentPropsWithoutRef<'div'>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}
export const ActionBarActions: FC<ActionBarActionsProps> = ({
  children,
  className,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('actions', testIdProp);
  return (
    <TestIdProvider value={testId}>
      <div
        {...rest}
        data-slot='action-bar-actions'
        data-testid={testId}
        className={cn('flex items-center gap-8', className)}
      >
        {children}
      </div>
    </TestIdProvider>
  );
};
ActionBarActions.displayName = 'ActionBarActions';
