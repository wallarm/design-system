import type { ComponentProps } from 'react';

import { type Curve, linePath } from '../../../geometry/linePath';
import { useTestId } from '../../testId';
import { chartParts } from './chartParts';
import { useChartGeometry } from './useChartGeometry';
import { useChartState } from './useChartState';

/** @experimental */
export type ChartLineProps = Omit<ComponentProps<'path'>, 'd'> & {
  /** The row's key. */
  row: string;
  /** Default `monotoneX`, which never overshoots a point. */
  curve?: Curve;
  /** Joins the line across missing values instead of breaking it. */
  connectNulls?: boolean;
  'data-testid'?: string;
};

/**
 * A row as a line through its points (`geometry.point`), in `currentColor`, broken at missing
 * values. Carries the row's state (`data-hidden`, `data-dimmed`, `data-emphasized`) and tone.
 * @experimental
 */
export function ChartLine({ row, curve = 'monotoneX', connectNulls, ...props }: ChartLineProps) {
  const geometry = useChartGeometry();
  const model = useChartState(state => state.model);
  const testId = useTestId(`line-${row}`, props['data-testid']);
  if (!geometry) return null;
  const index = model.rowIndex(row);
  const points = model.columns.map((_, column) => {
    const at = geometry.point({ row: index, column });
    return at ? ([at.x, at.y] as const) : null;
  });
  return (
    <chartParts.Series row={row} asChild data-testid={testId}>
      <path
        fill='none'
        stroke='currentColor'
        {...props}
        data-tone={model.rows[index]?.tone}
        d={linePath(points, { curve, connectNulls })}
      />
    </chartParts.Series>
  );
}
