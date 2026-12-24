import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { GripVertical } from '../../../icons';
import { cn } from '../../../recipes';
import { sortableListHandleClasses } from './classes';
import { SortableListParts } from './parts';

export type SortableListHandleProps = ComponentProps<typeof SortableListParts.Handle>;

export function SortableListHandle({ className, children, ...props }: SortableListHandleProps) {
  const testId = useTestId('handle');
  return (
    <SortableListParts.Handle
      data-testid={testId}
      {...props}
      className={cn(sortableListHandleClasses, className)}
    >
      {children ?? <GripVertical size='md' />}
    </SortableListParts.Handle>
  );
}
