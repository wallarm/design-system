import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { ChevronRight } from '../../../icons';
import { cn } from '../../../recipes';
import { toggleClasses } from './classes';
import { ReorderTreeParts } from './parts';

export type ReorderTreeToggleProps = ComponentProps<typeof ReorderTreeParts.Toggle>;

/** The chevron that opens and closes a folder; a rule keeps its space empty. */
export function ReorderTreeToggle({ className, children, ...props }: ReorderTreeToggleProps) {
  return (
    <ReorderTreeParts.Toggle
      data-testid={useTestId('toggle')}
      {...props}
      className={cn(toggleClasses, className)}
    >
      {children ?? <ChevronRight size='sm' />}
    </ReorderTreeParts.Toggle>
  );
}
