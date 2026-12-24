import type { ComponentProps } from 'react';

import { TestIdProvider, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { widgetClasses } from './classes';
import { DashboardGridParts } from './parts';

export type DashboardWidgetProps = ComponentProps<typeof DashboardGridParts.Widget>;

export function DashboardWidget({ className, children, ...props }: DashboardWidgetProps) {
  const testId = useTestId(`widget-${props.value}`);
  return (
    <DashboardGridParts.Widget
      data-testid={testId}
      {...props}
      className={cn(widgetClasses, className)}
    >
      <TestIdProvider value={testId}>{children}</TestIdProvider>
    </DashboardGridParts.Widget>
  );
}
DashboardWidget.displayName = 'DashboardWidget';
