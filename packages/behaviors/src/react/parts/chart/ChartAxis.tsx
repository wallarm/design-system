import type { ComponentProps } from 'react';

import { useTestId } from '../../testId';
import { useChartGeometry } from './useChartGeometry';

/** @experimental */
export type ChartAxisProps = ComponentProps<'g'> & {
  /** `bottom`: the x ticks under the plot. `left`: the y ticks beside it, centered on their lines. */
  side: 'bottom' | 'left';
  'data-testid'?: string;
};

/**
 * An axis' tick labels, from the geometry's ticks (thinned to fit, labelled): text in the
 * gutters the layout left, in `currentColor`.
 * @experimental
 */
export function ChartAxis({ side, ...props }: ChartAxisProps) {
  const geometry = useChartGeometry();
  const testId = useTestId(`axis-${side}`, props['data-testid']);
  if (!geometry) return null;
  const { plot } = geometry;
  const bottom = side === 'bottom';
  return (
    <g fill='currentColor' {...props} data-slot='chart-axis' data-side={side} data-testid={testId}>
      {(bottom ? geometry.xTicks : geometry.yTicks).map(tick => (
        <text
          key={tick.value}
          x={bottom ? tick.offset : plot.x - 6}
          y={bottom ? plot.y + plot.height + 14 : tick.offset}
          textAnchor={bottom ? 'middle' : 'end'}
          dominantBaseline={bottom ? undefined : 'middle'}
        >
          {tick.label}
        </text>
      ))}
    </g>
  );
}
