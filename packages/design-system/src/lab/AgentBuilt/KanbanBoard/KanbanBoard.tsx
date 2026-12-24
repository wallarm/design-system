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
  instructions = 'Arrow keys move between cards. Space or Enter picks a card up, arrow keys carry it, Space or Enter drops it and Escape puts it back.',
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
