import type { ComponentProps, ReactNode } from 'react';

import { TestIdProvider, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { columnClasses } from './classes';
import { shownOf } from './kanbanPrimitive';
import { KanbanParts } from './parts';

export type KanbanColumnProps = Omit<
  ComponentProps<typeof KanbanParts.Column>,
  'children' | 'value'
> & {
  /** The column's id, a key of the board's value. */
  value: string;
  /**
   * The column's parts, or a function of its card ids in order: it works without a controlled
   * value, and shows a move's draft, the moving card where it would land.
   */
  children?: ReactNode | ((cards: string[]) => ReactNode);
};

export function KanbanColumn({ className, children, ...props }: KanbanColumnProps) {
  const testId = useTestId(`column-${props.value}`);
  const cards = KanbanParts.useRoot(state => shownOf(state)[props.value]) ?? [];
  return (
    <KanbanParts.Column data-testid={testId} {...props} className={cn(columnClasses, className)}>
      <TestIdProvider value={testId}>
        {typeof children === 'function' ? children(cards) : children}
      </TestIdProvider>
    </KanbanParts.Column>
  );
}
