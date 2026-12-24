import type { FC, ReactNode } from 'react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';

export interface TabsLineActionsProps {
  children: ReactNode;
}

/** Controls at the right end of the tab bar, for actions about the whole section. */
export const TabsLineActions: FC<TabsLineActionsProps> = ({ children }) => {
  const testId = useTestId('line-actions');

  return (
    <div className={cn('ml-auto flex items-center gap-4')} data-testid={testId}>
      {children}
    </div>
  );
};

TabsLineActions.displayName = 'TabsLineActions';
