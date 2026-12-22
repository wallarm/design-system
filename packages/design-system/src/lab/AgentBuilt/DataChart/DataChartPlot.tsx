import { type ComponentProps, use } from 'react';
import { type ChartModel, cartesianLayout, matrixLayout } from '@wallarm-org/behaviors';
import { ChartPlot, ChartSurface } from '@wallarm-org/behaviors/react';
import { chartPlotClasses, chartSurfaceClasses, cn } from '../../../recipes';
import { DataChartContext } from './DataChartContext';

export type DataChartPlotProps = Omit<ComponentProps<typeof ChartPlot>, 'layout'>;

/**
 * The plot: the chart's tab stop and pointer surface, 240px tall, with the DS focus ring. Lays a
 * series model out on axes (`stacked`, `x`, `y` from `DataChart`), a cell model as a grid; its
 * children are the marks.
 */
export function DataChartPlot({ className, children, ...props }: DataChartPlotProps) {
  const { stacked, x, y } = use(DataChartContext);
  const layout = (
    model: ChartModel,
    size: { width: number; height: number },
    rows: readonly number[],
  ) =>
    model.shape === 'cells'
      ? matrixLayout(model, size, rows)
      : cartesianLayout(model, size, rows, { stacked, x, y });
  return (
    <ChartPlot {...props} layout={layout} className={cn(chartPlotClasses, className)}>
      <ChartSurface className={chartSurfaceClasses}>{children}</ChartSurface>
    </ChartPlot>
  );
}
DataChartPlot.displayName = 'DataChartPlot';
