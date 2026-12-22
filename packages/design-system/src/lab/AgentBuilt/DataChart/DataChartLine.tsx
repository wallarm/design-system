import type { ComponentProps } from 'react';
import { type Curve, linePath } from '@wallarm-org/behaviors';
import { ChartSeries, useChartState } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { seriesColor } from './seriesColor';

export interface DataChartLineProps extends Omit<ComponentProps<'path'>, 'd' | 'x' | 'y'> {
  /** The row `ChartRows` hands its render function. */
  row: { index: number; key: string };
  /** A column's x: `layout.x.center`, or a continuous scale over `model.columns[c].raw`. */
  x: (column: number) => number;
  /** A value's y: `layout.y`. */
  y: (value: number) => number;
  /** Default `monotoneX`. */
  curve?: Curve;
}

/**
 * A series as a line in its palette color, broken at missing values, dimmed while another
 * series is emphasized in the legend. Render it inside `ChartRows`, in the plot's svg.
 */
export function DataChartLine({
  row,
  x,
  y,
  curve = 'monotoneX',
  className,
  ...props
}: DataChartLineProps) {
  const model = useChartState(state => state.model);
  const points = model.columns.map((_, column) => {
    const value = model.value(row.index, column);
    return value === null ? null : ([x(column), y(value)] as [number, number]);
  });
  return (
    <ChartSeries row={row.key} asChild>
      <path
        fill='none'
        stroke='currentColor'
        strokeWidth={2}
        {...props}
        className={cn(
          seriesColor(row.index),
          'transition-opacity data-dimmed:opacity-30',
          className,
        )}
        d={linePath(points, { curve })}
      />
    </ChartSeries>
  );
}
DataChartLine.displayName = 'DataChartLine';
