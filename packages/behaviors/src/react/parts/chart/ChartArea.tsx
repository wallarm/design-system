import type { ComponentProps } from 'react';

import { areaPath, type Curve } from '../../../geometry/linePath';
import { useTestId } from '../../testId';
import { chartParts } from './chartParts';
import { useChartGeometry } from './useChartGeometry';
import { useChartState } from './useChartState';

/** @experimental */
export type ChartAreaProps = Omit<ComponentProps<'path'>, 'd'> & {
  /** The row's key. */
  row: string;
  /** Default `monotoneX`. */
  curve?: Curve;
  connectNulls?: boolean;
  'data-testid'?: string;
};

/**
 * A row as the area between its points and their baseline (0, or the segment below in a stack),
 * filled with `currentColor`. Carries the row's state and tone, as `ChartLine` does.
 * @experimental
 */
export function ChartArea({ row, curve = 'monotoneX', connectNulls, ...props }: ChartAreaProps) {
  const geometry = useChartGeometry();
  const model = useChartState(state => state.model);
  const testId = useTestId(`area-${row}`, props['data-testid']);
  if (!geometry) return null;
  const index = model.rowIndex(row);
  const points = model.columns.map((_, column) => geometry.point({ row: index, column }));
  return (
    <chartParts.Series row={row} asChild data-testid={testId}>
      <path
        fill='currentColor'
        stroke='none'
        {...props}
        data-tone={model.rows[index]?.tone}
        d={areaPath(
          points.map(p => (p ? ([p.x, p.y] as const) : null)),
          points.map(p => (p ? ([p.x, p.y0] as const) : null)),
          { curve, connectNulls },
        )}
      />
    </chartParts.Series>
  );
}
