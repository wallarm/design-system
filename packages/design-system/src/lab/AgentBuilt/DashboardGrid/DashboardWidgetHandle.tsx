import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { GripVertical } from '../../../icons';
import { cn } from '../../../recipes';
import { handleClasses } from './classes';
import { DashboardGridParts } from './parts';

export type DashboardWidgetHandleProps = ComponentProps<typeof DashboardGridParts.Handle>;

/** The grip a widget moves by: drag it, or focus it, press Space, move with the arrows and press Space again. */
export function DashboardWidgetHandle({
  className,
  children,
  ...props
}: DashboardWidgetHandleProps) {
  return (
    <DashboardGridParts.Handle
      data-testid={useTestId('handle')}
      {...props}
      className={cn(handleClasses, className)}
    >
      {children ?? <GripVertical />}
    </DashboardGridParts.Handle>
  );
}
DashboardWidgetHandle.displayName = 'DashboardWidgetHandle';
