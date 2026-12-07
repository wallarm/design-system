import type { ComponentProps } from 'react';
import { useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { gridClasses, hintClasses } from './classes';
import { DashboardGridParts } from './parts';

export type DashboardGridProps = ComponentProps<typeof DashboardGridParts.Root> & {
  /** What the move handles' description says. */
  moveHint?: string | undefined;
  /** What the resize handles' description says. */
  resizeHint?: string | undefined;
};

// The handles' descriptions, read by a screen reader only: inside the root, so their test ids
// derive from its own.
function Hint({ kind, children }: { kind: 'move' | 'resize'; children: string }) {
  return (
    <DashboardGridParts.Hint
      kind={kind}
      data-testid={useTestId(`hint-${kind}`)}
      className={hintClasses}
    >
      {children}
    </DashboardGridParts.Hint>
  );
}

export function DashboardGrid({
  className,
  children,
  moveHint = 'Drag, or press the arrow keys, to move the widget a cell at a time.',
  resizeHint = 'Drag, or press the arrow keys, to change the widget’s width and height a cell at a time.',
  ...props
}: DashboardGridProps) {
  return (
    <DashboardGridParts.Root {...props} className={cn(gridClasses, className)}>
      {children}
      <Hint kind='move'>{moveHint}</Hint>
      <Hint kind='resize'>{resizeHint}</Hint>
    </DashboardGridParts.Root>
  );
}
DashboardGrid.displayName = 'DashboardGrid';
