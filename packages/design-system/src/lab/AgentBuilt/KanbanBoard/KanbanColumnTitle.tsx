import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { columnTitleClasses } from './classes';
import { KanbanParts } from './parts';

export type KanbanColumnTitleProps = ComponentProps<typeof KanbanParts.ColumnTitle>;

export function KanbanColumnTitle({ className, ...props }: KanbanColumnTitleProps) {
  return (
    <KanbanParts.ColumnTitle
      data-testid={useTestId('title')}
      {...props}
      className={cn(columnTitleClasses, className)}
    />
  );
}
