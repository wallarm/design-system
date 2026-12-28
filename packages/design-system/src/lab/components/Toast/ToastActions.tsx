import type { ReactElement, ReactNode } from 'react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';

export interface ToastActionsProps {
  children?: ReactNode;
}

/** The row of a toast's action buttons, as DS `ToastActions` (which exports no Props type). */
export const ToastActions = ({ children }: ToastActionsProps): ReactElement => {
  const testId = useTestId('actions');

  return (
    <div className={cn('flex items-center gap-4')} data-testid={testId}>
      {children}
    </div>
  );
};

ToastActions.displayName = 'ToastActions';
