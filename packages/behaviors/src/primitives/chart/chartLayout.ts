// The seam between a chart's model and its pixels. The primitive reads a `ChartLayout`: where an
// address is drawn (`locate`) and what address is under a point (`pick`). The mark parts read a
// `ChartGeometry`, a layout plus everything they draw from: the plot, the ticks, each point and
// box. `cartesianLayout` and `matrixLayout` build one from a model and a size; a chart kind they
// don't cover writes its own from the same blocks (`chartGutters`, `thinTicks`, `formatTimeTicks`).
import type { ChartAddress, ChartModel } from '../../collections/chartModel';
import { type BandScale, bandScale, pointScale } from '../../geometry/bandScale';
import { type LinearScale, linearScale, niceDomain, niceTicks } from '../../geometry/linearScale';
import { nearestIndex } from '../../geometry/nearest';
import { type Stacked, stack } from '../../geometry/stack';
import { timeScale } from '../../geometry/timeScale';
import { formatNumber } from '../../text/number';
import {
  type ChartBox,
  type ChartMargin,
  chartGutters,
  fitTicks,
  formatTimeTicks,
  thinTicks,
} from './chartAxes';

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

/**
 * A tick: its value (a column index, a number or a time in ms), where it sits on its axis and
 * what it reads.
 * @experimental
 */
export interface ChartTick {
  value: number;
  offset: number;
  label: string;
}

/**
 * A layout plus everything the marks draw from: the size, the plot inside its gutters, the ticks
 * (thinned to fit and labelled), a line's vertex (`point`, its baseline `y0`) and a bar's or a
 * cell's box. Both return null for a hidden row or a missing value. Immutable.
 * @experimental
 */
export interface ChartGeometry extends ChartLayout {
  readonly width: number;
  readonly height: number;
  readonly plot: ChartBox;
  readonly xTicks: readonly ChartTick[];
  readonly yTicks: readonly ChartTick[];
  point(address: ChartAddress): { x: number; y: number; y0: number } | null;
  box(address: ChartAddress): ChartBox | null;
  /** 0..1, for marks colored by value (a heatmap); absent elsewhere. */
  intensity?(address: ChartAddress): number | null;
}

/**
 * Builds a geometry from the model, the plot's measured size and the visible rows: what
 * `ChartPlot`'s `layout` takes. `cartesianLayout` and `matrixLayout` have this shape.
 * @experimental
 */
export type ChartGeometryBuilder<G extends ChartGeometry = ChartGeometry> = (
  model: ChartModel,
  size: { width: number; height: number },
  rows: readonly number[],
) => G;

/**
 * What `cartesianLayout` infers, each overridable: the x scale (`time` for time x, else `band`),
 * the y domain (the visible values with 0, rounded), the tick counts and labels, the stack, the
 * pointer's snap and the gutters.
 * @experimental
 */
export interface CartesianOptions {
  x?: {
    scale?: 'band' | 'point' | 'time' | 'linear';
    /** The band scale's inner padding, 0..1. Default 0.3. */
    padding?: number;
    /** About how many ticks on a time or linear x. Default: as many as fit. */
    ticks?: number;
    format?: (value: string | number | Date) => string;
  };
  y?: {
    /** The value range; a null end is inferred. */
    domain?: readonly [number | null, number | null];
    /** Take 0 into the domain. Default true. */
    zero?: boolean;
    /** Round the domain's ends to ticks. Default true. */
    nice?: boolean;
    /** About how many ticks. Default one per 48px, 2 to 8. */
    ticks?: number;
    format?: (value: number) => string;
  };
  /** Stack the visible rows; `true` diverges around 0 when a value is negative. */
  stacked?: boolean | 'diverging';
  /** Side-by-side bars: each column's band split among the visible rows, a slice a row. */
  grouped?: boolean;
  /**
   * The rows (by key) `stacked` or `grouped` takes, default all: a line over stacked or grouped
   * bars stays its own value on the full band.
   */
  only?: readonly string[];
  /**
   * `column` picks the nearest column (lines); `point` only a box under the pointer. Default
   * `point` when stacked or grouped.
   */
  snap?: 'column' | 'point';
  margin?: ChartMargin;
  /** Px a tick label character takes, for the gutters. Default 6. */
  charWidth?: number;
}

/**
 * The geometry of a chart on x and y axes, with its scales: `x(column)` is a column's center and
 * `x.bandwidth` a bar's width (64px at most; a grouped row's bar is a slice of it, see `box`); `y` the value scale; `stack` the stack, when stacked.
 * @experimental
 */
export interface CartesianGeometry extends ChartGeometry {
  readonly x: ((column: number) => number) & { readonly bandwidth: number };
  readonly y: LinearScale;
  readonly stack: Stacked | null;
}

/** A bar's widest: a column or two on a wide plot stay bars, not slabs. */
const MAX_BAR = 64;

const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));

/** The smallest gap between neighbours of sorted numbers; Infinity with fewer than two. */
function smallestStep(sorted: readonly number[]) {
  let step = Number.POSITIVE_INFINITY;
  let previous: number | undefined;
  for (const value of sorted) {
    const gap = previous === undefined ? 0 : value - previous;
    if (gap > 0 && gap < step) step = gap;
    previous = value;
  }
  return step;
}

/**
 * Lays a series model out on x and y axes (lines, areas, columns, stacks, a mix), over the visible
 * `rows`, so hiding a row rescales and re-stacks. See `CartesianOptions` for what it infers.
 * @experimental
 */
export function cartesianLayout(
  model: ChartModel,
  size: { width: number; height: number },
  rows: readonly number[],
  options: CartesianOptions = {},
): CartesianGeometry {
  const { charWidth = 6, margin = 'auto' } = options;
  const n = model.columns.length;
  const locale = model.locale;
  const value = (row: number, column: number) => model.value(row, column);
  // The rows the stack or the groups take: `only`, else every visible row.
  const only = options.only && new Set(options.only.map(key => model.rowIndex(key)));
  const inSet = (row: number) => !only || only.has(row);
  const setRows = rows.filter(inSet);
  // The stack and the value range, over the visible rows: the stack's rows by their stack.
  let negative = false;
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const row of rows) {
    const own = !options.stacked || !inSet(row);
    for (let c = 0; c < n; c++) {
      const v = value(row, c);
      if (v === null) continue;
      if (v < 0 && !own) negative = true;
      if (!own) continue;
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
  const stacked =
    options.stacked && setRows.length
      ? stack(model.rows.length, n, value, {
          rows: setRows,
          offset: options.stacked === 'diverging' || negative ? 'diverging' : 'none',
        })
      : null;
  if (stacked) [lo, hi] = [Math.min(lo, stacked.min), Math.max(hi, stacked.max)];
  if (!(lo <= hi)) [lo, hi] = [0, 1];
  const inStack = (row: number) => !!stacked && inSet(row);
  // A grouped row's slice of its column's band.
  const slot = new Int32Array(model.rows.length).fill(-1);
  const groupRows = options.grouped && !stacked ? setRows : [];
  if (groupRows.length > 1) {
    groupRows.forEach((row, i) => {
      slot[row] = i;
    });
  }
  if (options.y?.zero !== false) [lo, hi] = [Math.min(lo, 0), Math.max(hi, 0)];
  const [d0, d1] = options.y?.domain ?? [null, null];
  if (d0 != null) lo = d0;
  if (d1 != null) hi = d1;
  const count = options.y?.ticks ?? clamp(Math.round((size.height - 26) / 48), 2, 8);
  const domain = options.y?.nice === false ? ([lo, hi] as const) : niceDomain(lo, hi, count);
  const yFormat =
    options.y?.format ?? ((v: number) => formatNumber(v, locale, { notation: 'compact' }));
  const yValues = niceTicks(domain[0], domain[1], count);
  const yLabels = yValues.map(yFormat);
  // The x scale, by what x is.
  const kind = options.x?.scale ?? (model.xType === 'time' ? 'time' : 'band');
  const raws = model.columns.map(column => Number(column.raw));
  const columnLabels = model.columns.map((column, c) =>
    options.x?.format
      ? options.x.format(model.xType === 'time' ? new Date(Number(column.raw)) : column.raw)
      : model.formatX(c),
  );
  const plot = chartGutters(
    size,
    { left: yLabels, bottom: n ? columnLabels : [] },
    { margin, charWidth },
  );
  const range = [plot.x, plot.x + plot.width] as const;
  let center: (column: number) => number;
  let barWidth: number;
  let xTicks: { value: number; offset: number; label: string }[];
  if (kind === 'time' || kind === 'linear') {
    const sorted = [...raws].sort((a, b) => a - b);
    const step = smallestStep(sorted);
    // Half a step more at each end, so the first and the last bar fit.
    const pad = kind === 'time' && Number.isFinite(step) ? step / 2 : 0;
    const ends = [(sorted[0] ?? 0) - pad, (sorted.at(-1) ?? 1) + pad] as const;
    const time = kind === 'time' ? timeScale(ends, range, { utc: model.utc }) : null;
    const at: (value: number) => number = time ?? linearScale(ends, range);
    center = column => at(raws[column] ?? 0);
    const stepPx = Number.isFinite(step) ? Math.abs(at(ends[0] + step) - at(ends[0])) : plot.width;
    barWidth = Math.min(MAX_BAR, Math.max(1, stepPx * 0.8));
    const labelWidth = (kind === 'time' ? 5 : 4) * charWidth;
    const target = options.x?.ticks ?? Math.max(2, Math.floor(plot.width / (labelWidth + 16)));
    if (time) {
      const ticks = time.ticks(target);
      const format = options.x?.format;
      const labels = format
        ? ticks.map(t => format(t))
        : formatTimeTicks(ticks, { utc: model.utc, locale });
      xTicks = ticks.map((t, i) => ({
        value: t.getTime(),
        offset: at(t.getTime()),
        label: labels[i] ?? '',
      }));
    } else {
      xTicks = niceTicks(ends[0], ends[1], target).map(v => ({
        value: v,
        offset: at(v),
        label: options.x?.format ? options.x.format(v) : formatNumber(v, locale),
      }));
    }
    xTicks = fitTicks(xTicks, plot, charWidth);
  } else {
    const scale =
      kind === 'point'
        ? pointScale(n, range)
        : bandScale(n, range, { paddingInner: options.x?.padding ?? 0.3 });
    center = scale.center;
    barWidth = Math.min(
      MAX_BAR,
      kind === 'point' ? Math.max(1, scale.step * 0.8) : scale.bandwidth,
    );
    xTicks = thinTicks(columnLabels, scale.step, charWidth).map(c => ({
      value: c,
      offset: scale.center(c),
      label: columnLabels[c] ?? '',
    }));
  }
  const y = linearScale(domain, [plot.y + plot.height, plot.y]);
  const baseline = y(clamp(0, Math.min(domain[0], domain[1]), Math.max(domain[0], domain[1])));
  // Every visible vertex's top and bottom, precomputed: a pointer move reads arrays only.
  const width = model.rows.length * n;
  const tops = new Float64Array(width).fill(Number.NaN);
  const bottoms = new Float64Array(width).fill(Number.NaN);
  for (const row of rows) {
    for (let c = 0; c < n; c++) {
      const v = value(row, c);
      if (v === null) continue;
      const at = row * n + c;
      if (stacked && inStack(row)) {
        const a = y(stacked.hi(row, c));
        const b = y(stacked.lo(row, c));
        tops[at] = Math.min(a, b);
        bottoms[at] = Math.max(a, b);
      } else {
        tops[at] = Math.min(y(v), baseline);
        bottoms[at] = Math.max(y(v), baseline);
      }
    }
  }
  const index = ({ row, column }: ChartAddress) =>
    row >= 0 && column >= 0 && row < model.rows.length && column < n ? row * n + column : -1;
  const slice = barWidth / Math.max(1, groupRows.length);
  // The x a row's mark sits on: the column's center, or its slice's center when grouped.
  const xOf = (row: number, column: number) => {
    const s = slot[row] ?? -1;
    return s < 0 ? center(column) : center(column) - barWidth / 2 + slice * (s + 0.5);
  };
  const point = (a: ChartAddress) => {
    const at = index(a);
    const top = tops[at];
    if (at < 0 || top === undefined || Number.isNaN(top)) return null;
    const v = value(a.row, a.column) ?? 0;
    // A line's vertex is the value's end: the top of a positive bar, the bottom of a negative one.
    const stackedRow = inStack(a.row) && stacked;
    const end = stackedRow ? y(stackedRow.hi(a.row, a.column)) : y(v);
    const base = stackedRow ? y(stackedRow.lo(a.row, a.column)) : baseline;
    return { x: xOf(a.row, a.column), y: end, y0: base };
  };
  const box = (a: ChartAddress) => {
    const at = index(a);
    const top = tops[at];
    const bottom = bottoms[at];
    if (at < 0 || top === undefined || bottom === undefined || Number.isNaN(top)) return null;
    const width = (slot[a.row] ?? -1) < 0 ? barWidth : slice;
    return {
      x: xOf(a.row, a.column) - width / 2,
      y: top,
      width,
      height: bottom - top,
    };
  };
  const snap = options.snap ?? (stacked || groupRows.length > 1 ? 'point' : 'column');
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => center(a) - center(b));
  const px = Float64Array.from(order, center);
  return {
    width: size.width,
    height: size.height,
    plot,
    xTicks,
    yTicks: yValues.map((v, i) => ({ value: v, offset: y(v), label: yLabels[i] ?? '' })),
    x: Object.assign((column: number) => center(column), { bandwidth: barWidth }),
    y,
    stack: stacked,
    point,
    box,
    locate: snap === 'point' ? box : point,
    pick(x, py) {
      const column = order[nearestIndex(px, x)];
      if (column === undefined) return null;
      if (snap === 'point' && Math.abs(x - center(column)) > barWidth / 2) return null;
      let best: number | undefined;
      let distance = Number.POSITIVE_INFINITY;
      for (const row of rows) {
        const at = row * n + column;
        const top = tops[at];
        const bottom = bottoms[at];
        if (top === undefined || bottom === undefined || Number.isNaN(top)) continue;
        if (snap === 'point') {
          // The bar under the pointer: its slice of the band when grouped, else the band.
          const left = xOf(row, column) - ((slot[row] ?? -1) < 0 ? barWidth : slice) / 2;
          const right = left + ((slot[row] ?? -1) < 0 ? barWidth : slice);
          if (x >= left && x <= right && py >= top && py <= bottom) return { row, column };
          continue;
        }
        const vertex = point({ row, column })?.y ?? top;
        const d = Math.abs(vertex - py);
        if (d < distance) {
          distance = d;
          best = row;
        }
      }
      return best === undefined ? null : { row: best, column };
    },
  };
}

/**
 * The geometry of a cell chart (a heatmap), with its two band scales: `x` over the columns, `y`
 * over the visible rows' positions.
 * @experimental
 */
export interface MatrixGeometry extends ChartGeometry {
  readonly x: BandScale;
  readonly y: BandScale;
  intensity(address: ChartAddress): number | null;
}

/**
 * Lays a cell model out as a grid of bands: a column a band on x, a visible row a band on y (a
 * hidden row leaves no gap). `intensity` is a cell's value in the visible range (or
 * `color.domain`), 0.08 to 1 so the lowest cell stays visible. The x ticks are thinned to fit.
 * @experimental
 */
export function matrixLayout(
  model: ChartModel,
  size: { width: number; height: number },
  rows: readonly number[],
  options: {
    padding?: number;
    color?: { domain?: readonly [number, number] };
    x?: { format?: (value: string | number | Date) => string };
    margin?: ChartMargin;
    charWidth?: number;
  } = {},
): MatrixGeometry {
  const { padding = 0.08, charWidth = 6, margin = 'auto' } = options;
  const n = model.columns.length;
  const yLabels = rows.map(row => model.rows[row]?.label ?? '');
  const xLabels = model.columns.map((column, c) =>
    options.x?.format
      ? options.x.format(model.xType === 'time' ? new Date(Number(column.raw)) : column.raw)
      : model.formatX(c),
  );
  const plot = chartGutters(size, { left: yLabels, bottom: xLabels }, { margin, charWidth });
  const x = bandScale(n, [plot.x, plot.x + plot.width], { paddingInner: padding });
  const y = bandScale(rows.length, [plot.y, plot.y + plot.height], { paddingInner: padding });
  const position = new Int32Array(model.rows.length).fill(-1);
  rows.forEach((row, i) => {
    position[row] = i;
  });
  let [lo, hi] = options.color?.domain ?? [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  if (!options.color?.domain) {
    for (const row of rows) {
      for (let c = 0; c < n; c++) {
        const v = model.value(row, c);
        if (v === null) continue;
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
  }
  const box = ({ row, column }: ChartAddress) => {
    const at = position[row] ?? -1;
    if (at < 0 || column < 0 || column >= n || model.value(row, column) === null) return null;
    return { x: x(column), y: y(at), width: x.bandwidth, height: y.bandwidth };
  };
  const inside = (scale: BandScale, index: number, px: number) =>
    index >= 0 && px >= scale(index) && px <= scale(index) + scale.bandwidth;
  return {
    width: size.width,
    height: size.height,
    plot,
    x,
    y,
    xTicks: thinTicks(xLabels, x.step, charWidth).map(c => ({
      value: c,
      offset: x.center(c),
      label: xLabels[c] ?? '',
    })),
    yTicks: yLabels.map((label, i) => ({ value: i, offset: y.center(i), label })),
    box,
    locate: box,
    point: a => {
      const b = box(a);
      return b && { x: b.x + b.width / 2, y: b.y + b.height / 2, y0: b.y + b.height };
    },
    intensity: ({ row, column }) => {
      const v = model.value(row, column);
      if (v === null) return null;
      return hi > lo ? clamp((v - lo) / (hi - lo), 0.08, 1) : 1;
    },
    pick(px, py) {
      const column = x.indexAt(px);
      const at = y.indexAt(py);
      const row = rows[at];
      if (row === undefined || !inside(x, column, px) || !inside(y, at, py)) return null;
      return model.value(row, column) === null ? null : { row, column };
    },
  };
}
