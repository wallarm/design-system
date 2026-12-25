import { type ComponentPropsWithoutRef, type FC, type Ref, useContext } from 'react';

import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { HStack } from '../Stack';
import { ActionBarClear } from './ActionBarClear';
import { ActionBarContext } from './ActionBarContext';
import { ActionBarCount } from './ActionBarCount';
import { ActionBarSelectAll } from './ActionBarSelectAll';
import { ActionBarSeparator } from './ActionBarSeparator';

export interface ActionBarSelectionProps extends ComponentPropsWithoutRef<'div'>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}
export const ActionBarSelection: FC<ActionBarSelectionProps> = ({
  children,
  className,
  ref,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('selection', testIdProp);
  const context = useContext(ActionBarContext);
  return (
    <TestIdProvider value={testId}>
      <div
        {...rest}
        ref={ref}
        data-slot='action-bar-selection'
        data-testid={testId}
        className={cn('flex items-center gap-16 p-8', className)}
      >
        {children ?? (
          <>
            <ActionBarCount />
            <HStack gap={6}>
              {context?.onSelectAll && (
                <>
                  <ActionBarSelectAll />
                  <ActionBarSeparator />
                </>
              )}
              <ActionBarClear />
            </HStack>
          </>
        )}
      </div>
    </TestIdProvider>
  );
};
ActionBarSelection.displayName = 'ActionBarSelection';
