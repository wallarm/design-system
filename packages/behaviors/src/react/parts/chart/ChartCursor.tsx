import type { ComponentProps } from 'react';

import { chart } from '../../../primitives/chart/chartPrimitive';
import { usePart } from '../../createParts';
import { useChartGeometry } from './useChartGeometry';

/** @experimental */
export type ChartCursorProps = ComponentProps<'line'> & { 'data-testid'?: string };

/**
 * A hairline down the plot at the active point's x while one is active, moved by the
 * `--chart-x` the chart paints: a pointer move renders nothing. Put it in `ChartSurface`.
 * @experimental
 */
export function ChartCursor({ style, ...props }: ChartCursorProps) {
  const geometry = useChartGeometry();
  const { plot } = geometry ?? { plot: { y: 0, height: 0 } };
  return usePart(
    chart,
    'cursor',
    {},
    {
      x1: 0,
      x2: 0,
      y1: plot.y,
      y2: plot.y + plot.height,
      stroke: 'currentColor',
      pointerEvents: 'none',
      ...props,
      style: { transform: 'translateX(var(--chart-x))', ...style },
    },
    'line',
  );
}
