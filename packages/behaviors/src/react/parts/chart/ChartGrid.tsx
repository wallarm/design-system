import type { ComponentProps } from 'react';

import { useTestId } from '../../testId';
import { useChartGeometry } from './useChartGeometry';

/** @experimental */
export type ChartGridProps = ComponentProps<'g'> & {
  /** Lines across the plot at the y ticks (default), down it at the x ticks, or both. */
  axis?: 'x' | 'y' | 'both';
  'data-testid'?: string;
};

/**
 * Grid lines across the plot at the geometry's ticks, in `currentColor`.
 * @experimental
 */
export function ChartGrid({ axis = 'y', ...props }: ChartGridProps) {
  const geometry = useChartGeometry();
  const testId = useTestId('grid', props['data-testid']);
  if (!geometry) return null;
  const { plot } = geometry;
  return (
    <g stroke='currentColor' {...props} data-slot='chart-grid' data-testid={testId}>
      {axis !== 'x' &&
        geometry.yTicks.map(tick => (
          <line
            key={`y${tick.value}`}
            x1={plot.x}
            x2={plot.x + plot.width}
            y1={tick.offset}
            y2={tick.offset}
          />
        ))}
      {axis !== 'y' &&
        geometry.xTicks.map(tick => (
          <line
            key={`x${tick.value}`}
            x1={tick.offset}
            x2={tick.offset}
            y1={plot.y}
            y2={plot.y + plot.height}
          />
        ))}
    </g>
  );
}
