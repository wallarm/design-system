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
  moveHint = 'Drag to move the widget. Or press Space to pick it up, the arrow keys to move it a cell at a time, Space to drop it and Escape to put it back.',
  resizeHint = 'Drag to resize the widget. Or press Space to pick up its corner, the arrow keys to change its width and height a cell at a time, Space to drop it and Escape to put it back.',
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
