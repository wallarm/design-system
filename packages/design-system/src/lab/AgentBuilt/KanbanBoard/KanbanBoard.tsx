import type { ComponentProps } from 'react';
import { cn } from '../../../recipes';
import { boardClasses, instructionsClasses } from './classes';
import { KanbanParts } from './parts';

export type KanbanBoardProps = ComponentProps<typeof KanbanParts.Root> & {
  /** What a screen reader hears on how to move cards. */
  instructions?: string | undefined;
};

export function KanbanBoard({
  className,
  children,
  instructions = 'Arrow keys move between cards. Alt and arrow keys move the focused card.',
  ...props
}: KanbanBoardProps) {
  return (
    <KanbanParts.Root {...props} className={cn(boardClasses, className)}>
      <KanbanParts.Instructions className={instructionsClasses}>
        {instructions}
      </KanbanParts.Instructions>
      {children}
    </KanbanParts.Root>
  );
}
