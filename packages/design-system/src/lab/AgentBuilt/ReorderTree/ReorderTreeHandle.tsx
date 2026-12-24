import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { GripVertical } from '../../../icons';
import { cn } from '../../../recipes';
import { handleClasses } from './classes';
import { ReorderTreeParts } from './parts';

export type ReorderTreeHandleProps = ComponentProps<typeof ReorderTreeParts.Handle>;

/** The grip a row is dragged by; Space or Enter on the row is its keyboard twin. */
export function ReorderTreeHandle({ className, children, ...props }: ReorderTreeHandleProps) {
  return (
    <ReorderTreeParts.Handle
      data-testid={useTestId('handle')}
      {...props}
      className={cn(handleClasses, className)}
    >
      {children ?? <GripVertical size='sm' />}
    </ReorderTreeParts.Handle>
  );
}
