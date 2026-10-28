import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';

export interface CommandEmptyProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export const CommandEmpty: FC<CommandEmptyProps> = ({ ref, children, className, ...props }) => {
  const testId = useTestId('empty');

  return (
    <div
      {...props}
      ref={ref}
      data-slot='command-empty'
      data-testid={testId}
      className={cn('px-8 py-8', className)}
    >
      {children}
    </div>
  );
};

CommandEmpty.displayName = 'CommandEmpty';
