import type { FC, PropsWithChildren, ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';

export const ToastIcon: FC<
  PropsWithChildren<{ iconKey?: string | null; previous?: ReactNode }>
> = ({ children, iconKey, previous }) => {
  const testId = useTestId('icon');

  return (
    <div
      className='grid shrink-0 pt-2 pb-2'
      data-slot='toast-icon'
      data-part='toast-icon'
      data-testid={testId}
    >
      <div
        key={iconKey}
        className={cn(
          'col-start-1 row-start-1 flex transition-opacity duration-fade ease-out',
          previous && 'starting:opacity-0',
        )}
      >
        {children}
      </div>
      {previous && (
        <div
          key={`previous-${iconKey}`}
          aria-hidden
          inert
          className='col-start-1 row-start-1 flex opacity-0 transition-opacity duration-fade-exit ease-out starting:opacity-100'
        >
          {previous}
        </div>
      )}
    </div>
  );
};

ToastIcon.displayName = 'ToastIcon';
