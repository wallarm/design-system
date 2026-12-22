import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { commandGroupLabelVariants } from './classes';

export interface CommandGroupLabelProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export const CommandGroupLabel: FC<CommandGroupLabelProps> = ({
  ref,
  children,
  className,
  ...props
}) => {
  const testId = useTestId('group-label');

  return (
    <div
      {...props}
      ref={ref}
      data-slot='command-group-label'
      data-testid={testId}
      className={cn(commandGroupLabelVariants(), className)}
    >
      {children}
    </div>
  );
};

CommandGroupLabel.displayName = 'CommandGroupLabel';
