import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';

export interface CommandGroupProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export const CommandGroup: FC<CommandGroupProps> = ({ ref, children, className, ...props }) => {
  const testId = useTestId('group');

  return (
    <div
      {...props}
      ref={ref}
      data-slot='command-group'
      data-testid={testId}
      role='group'
      className={cn('[&:not(:first-child)]:mt-4', className)}
    >
      {children}
    </div>
  );
};

CommandGroup.displayName = 'CommandGroup';
