import type { ComponentProps } from 'react';
import { useTestId } from '../../testId';
import { chartParts } from './chartParts';
import { useChartGeometry } from './useChartGeometry';
import { useChartState } from './useChartState';

/** @experimental */
export type ChartRectsProps = ComponentProps<'g'> & {
  /** The row's key. */
  row: string;
  /** Side-by-side bars: this row's place among `count`, each taking a share of the box. */
  group?: { index: number; count: number };
  /** The corner radius. */
  rx?: number;
  'data-testid'?: string;
};

/**
 * A row as a `rect` a present value (`geometry.box`): bars, stack segments, heatmap cells, ranges.
 * A group of the row's state, each rect a point with `data-active`, `data-dimmed` and
 * `data-missing`; a layout with `intensity` sets each rect's `fill-opacity`. A pointer move
 * re-renders the two rects it changes.
 * @experimental
 */
export function ChartRects({ row, group, rx, ...props }: ChartRectsProps) {
  const geometry = useChartGeometry();
  const model = useChartState(state => state.model);
  const testId = useTestId(`rects-${row}`, props['data-testid']);
  const base = useTestId();
  if (!geometry) return null;
  const index = model.rowIndex(row);
  return (
    <chartParts.Series row={row} asChild data-testid={testId}>
      <g fill='currentColor' {...props} data-tone={model.rows[index]?.tone}>
        {model.columns.map((column, c) => {
          const box = geometry.box({ row: index, column: c });
          if (!box) return null;
          const width = group ? box.width / group.count : box.width;
          const x = group ? box.x + width * group.index : box.x;
          const shade = geometry.intensity?.({ row: index, column: c });
          return (
            <chartParts.Point
              key={column.key}
              row={row}
              column={c}
              asChild
              data-testid={base && `${base}--rect-${row}-${column.key}`}
            >
              <rect
                x={x}
                y={box.y}
                width={width}
                height={box.height}
                rx={rx}
                fillOpacity={shade ?? undefined}
              />
            </chartParts.Point>
          );
        })}
      </g>
    </chartParts.Series>
  );
}
