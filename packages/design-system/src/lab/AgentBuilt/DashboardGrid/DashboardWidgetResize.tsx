import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { MoveDiagonal2 } from '../../../icons';
import { cn } from '../../../recipes';
import { resizeClasses } from './classes';
import { DashboardGridParts } from './parts';

export type DashboardWidgetResizeProps = ComponentProps<typeof DashboardGridParts.Resize>;

/**
 * The corner a widget resizes by, at its bottom inline end: drag it, or focus it, press Space, resize
 * with the arrows and press Space again.
 */
export function DashboardWidgetResize({
  className,
  children,
  ...props
}: DashboardWidgetResizeProps) {
  return (
    <DashboardGridParts.Resize
      data-testid={useTestId('resize')}
      {...props}
      className={cn(resizeClasses, className)}
    >
      {children ?? <MoveDiagonal2 />}
    </DashboardGridParts.Resize>
  );
}
DashboardWidgetResize.displayName = 'DashboardWidgetResize';
