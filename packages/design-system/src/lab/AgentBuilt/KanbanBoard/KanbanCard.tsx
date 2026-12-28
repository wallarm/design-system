import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { cardClasses } from './classes';
import { KanbanParts } from './parts';

export type KanbanCardProps = ComponentProps<typeof KanbanParts.Card>;

export function KanbanCard({ className, ...props }: KanbanCardProps) {
  const testId = useTestId(`card-${props.value}`);
  return (
    <KanbanParts.Card data-testid={testId} {...props} className={cn(cardClasses, className)} />
  );
}
