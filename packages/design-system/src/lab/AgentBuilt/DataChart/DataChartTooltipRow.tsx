import type { ComponentProps } from 'react';

import type { ChartPointInfo } from '@wallarm-org/behaviors';
import { useChartState, useTestId } from '@wallarm-org/behaviors/react';

import { chartSeriesColor, chartTooltipRowClasses, cn } from '../../../recipes';
import { dotClasses } from './classes';

export interface DataChartTooltipRowProps extends ComponentProps<'div'> {
  /** The point, as `ChartTooltipItems` hands it. */
  point: ChartPointInfo;
}

/**
 * A row of the hover card: the series' dot, its label and the value, in the readout's words. A
 * heatmap's row names what the value is (`valueLabel`) and has no dot.
 */
export function DataChartTooltipRow({ point, className, ...props }: DataChartTooltipRowProps) {
  const testId = useTestId(`tooltip-row-${point.rowKey}`);
  const cells = useChartState(state => state.model.shape === 'cells');
  const valueLabel = useChartState(state => state.model.valueLabel);
  return (
    <div
      data-testid={testId}
      {...props}
      data-slot='data-chart-tooltip-row'
      className={cn(chartTooltipRowClasses, cells && 'pl-0', className)}
    >
      {!cells && (
        <span
          className={cn(
            dotClasses,
            'absolute top-4 left-0',
            chartSeriesColor({ index: point.address.row, tone: point.tone }),
          )}
        />
      )}
      <span className='min-w-0 truncate'>{cells ? valueLabel : point.rowLabel}</span>
      <span className='ml-auto shrink-0 font-medium'>{point.valueText}</span>
    </div>
  );
}
DataChartTooltipRow.displayName = 'DataChartTooltipRow';
