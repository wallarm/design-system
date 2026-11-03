import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import { useTestId } from '../../utils/testId';
import { commandBodyVariants } from './classes';
import { useCommandContext } from './CommandContext';

export interface CommandBodyProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export const CommandBody: FC<CommandBodyProps> = ({ ref, children, className, ...props }) => {
  const testId = useTestId('body');
  const { listRef } = useCommandContext();

  return (
    <div
      {...props}
      ref={mergeRefs(listRef, ref)}
      data-slot='command-body'
      data-testid={testId}
      role='listbox'
      className={cn(commandBodyVariants(), className)}
    >
      {children}
    </div>
  );
};

CommandBody.displayName = 'CommandBody';
