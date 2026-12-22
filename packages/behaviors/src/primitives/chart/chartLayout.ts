// The one seam between a chart's model and its pixels: where an address is drawn (`locate`) and
// what address is under a point (`pick`). The consumer's renderer supplies it through these
// factories, from our scales or its own, so the hit-test and the drawing share one source.
import type { ChartAddress, ChartModel } from '../../collections/chartModel';
import type { BandScale } from '../../geometry/bandScale';
import { nearestIndex } from '../../geometry/nearest';
import type { Stacked } from '../../geometry/stack';

/**
 * Where an address is drawn, in plot-local pixels: a point, or a box with `width` and `height`.
 * @experimental
 */
export interface ChartRect {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

/**
 * A chart's geometry as the primitive reads it: the tooltip anchor, the cursor and the focus cell
 * come from `locate`, the pointer's address from `pick`. Never reads the DOM.
 * @experimental
 */
export interface ChartLayout {
  /** Where an address is drawn, or null when it isn't (a missing or hidden value). */
  locate(address: ChartAddress): ChartRect | null;
  /** The address under a plot-local point, or null. */
  pick(x: number, y: number): ChartAddress | null;
}

/** Columns sorted by pixel: a reversed or right-to-left axis still bisects. */
function sortedColumns(count: number, x: (column: number) => number) {
  const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => x(a) - x(b));
  return { order, px: Float64Array.from(order, i => x(i)) };
}

/**
 * The layout of a chart on x and y axes (line, area, column, bar). `x` maps a column to its
 * center, `y` a value to its pixel: our `pointScale(…).center` and `linearScale`, or a renderer's
 * own scales. With `stack`, points sit on their segments' tops; with `bandwidth`, they are boxes.
 * `snap: 'column'` (default) picks the nearest column and, in it, the visible row nearest the
 * pointer's y; `'point'` picks only a segment under the pointer.
 * @experimental
 */
export function cartesian(
  model: ChartModel,
  options: {
    x: (column: number) => number;
    y: (value: number) => number;
    bandwidth?: number;
    stack?: Stacked;
    snap?: 'column' | 'point';
    visibleRows: readonly number[];
  },
): ChartLayout {
  const { x, y, bandwidth = 0, stack, snap = 'column', visibleRows } = options;
  const columns = sortedColumns(model.columns.length, x);
  const shown = (row: number) => visibleRows.includes(row);
  const locate = ({ row, column }: ChartAddress): ChartRect | null => {
    const value = model.value(row, column);
    if (value === null || !shown(row)) return null;
    const center = x(column);
    const top = y(stack ? Math.max(stack.hi(row, column), stack.lo(row, column)) : value);
    const box = bandwidth ? { x: center - bandwidth / 2, width: bandwidth } : { x: center };
    if (!stack) return { ...box, y: top };
    const bottom = y(Math.min(stack.hi(row, column), stack.lo(row, column)));
    return { ...box, y: top, height: bottom - top };
  };
  return {
    locate,
    pick(px, py) {
      const at = nearestIndex(columns.px, px);
      const column = columns.order[at];
      if (column === undefined) return null;
      if (snap === 'point') {
        if (Math.abs(px - x(column)) > bandwidth / 2) return null;
        const row = visibleRows.find(r => {
          const rect = locate({ row: r, column });
          return !!rect && py >= rect.y && py <= rect.y + (rect.height ?? 0);
        });
        return row === undefined ? null : { row, column };
      }
      let best: ChartAddress | null = null;
      let distance = Number.POSITIVE_INFINITY;
      for (const row of visibleRows) {
        const rect = locate({ row, column });
        if (!rect) continue;
        const d = Math.abs(rect.y + (rect.height ?? 0) / 2 - py);
        if (d < distance) {
          distance = d;
          best = { row, column };
        }
      }
      return best;
    },
  };
}

/**
 * The layout of a cell chart (a heatmap): a band a column on `x`, a band a visible row on `y`.
 * `y` counts visible positions, not model rows: draw a row at `y(row.position)` (`ChartRows`).
 * `pick` takes the band under the point, null outside every band.
 * @experimental
 */
export function cells(
  model: ChartModel,
  options: { x: BandScale; y: BandScale; visibleRows: readonly number[] },
): ChartLayout {
  const { x, y, visibleRows } = options;
  const inside = (scale: BandScale, index: number, px: number) =>
    index >= 0 && px >= scale(index) && px <= scale(index) + scale.bandwidth;
  return {
    locate: ({ row, column }) => {
      const position = visibleRows.indexOf(row);
      if (position < 0 || model.value(row, column) === null) return null;
      return { x: x(column), y: y(position), width: x.bandwidth, height: y.bandwidth };
    },
    pick(px, py) {
      const column = x.indexAt(px);
      const position = y.indexAt(py);
      const row = visibleRows[position];
      if (row === undefined || !inside(x, column, px) || !inside(y, position, py)) return null;
      return model.value(row, column) === null ? null : { row, column };
    },
  };
}
