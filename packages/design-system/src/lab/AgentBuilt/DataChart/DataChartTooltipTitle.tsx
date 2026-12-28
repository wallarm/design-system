import type { ComponentProps } from 'react';

import { useChartState, useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { tooltipTitleClasses } from './classes';

export type DataChartTooltipTitleProps = ComponentProps<'div'>;

/** The hover card's title: the active x, or a heatmap cell's row and x. */
export function DataChartTooltipTitle({ className, ...props }: DataChartTooltipTitleProps) {
  const testId = useTestId('tooltip-title');
  const title = useChartState(({ active, model }) => {
    if (!active) return '';
    const x = model.formatX(active.column);
    return model.shape === 'cells' ? `${model.rows[active.row]?.label ?? ''} · ${x}` : x;
  });
  return (
    <div
      data-testid={testId}
      {...props}
      data-slot='data-chart-tooltip-title'
      className={cn(tooltipTitleClasses, className)}
    >
      {title}
    </div>
  );
}
DataChartTooltipTitle.displayName = 'DataChartTooltipTitle';
