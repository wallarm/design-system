// SVG path data for a line through points, straight or smooth: `monotoneX` is the Fritsch–Carlson
// curve d3-shape's `curveMonotoneX` draws (recharts' `monotone`), which never overshoots a point,
// so a smoothed line never dips below zero between two zero points.

/**
 * How a line joins its points.
 * @experimental
 */
export type Curve = 'linear' | 'monotoneX';

/** A point, or null for a missing value. */
type Point = readonly [number, number] | null;

const sign = (x: number) => (x < 0 ? -1 : 1);

/** The tangent at the middle of three points (d3-shape's `slope3`). */
function middleSlope(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) {
  const h0 = x1 - x0;
  const h1 = x2 - x1;
  const s0 = (y1 - y0) / (h0 || (h1 < 0 ? -0 : 0));
  const s1 = (y2 - y1) / (h1 || (h0 < 0 ? -0 : 0));
  const p = (s0 * h1 + s1 * h0) / (h0 + h1);
  return (sign(s0) + sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
}

/** The tangent at an end, from the one next to it (d3-shape's `slope2`). */
function endSlope(x0: number, y0: number, x1: number, y1: number, t: number) {
  const h = x1 - x0;
  return h ? ((3 * (y1 - y0)) / h - t) / 2 : t;
}

function monotone(points: readonly (readonly [number, number])[]) {
  const [first] = points;
  if (!first) return '';
  if (points.length === 1) return `M${first[0]},${first[1]}Z`;
  if (points.length === 2) return `M${first[0]},${first[1]}L${points[1]?.[0]},${points[1]?.[1]}`;
  const n = points.length;
  const slopes = new Array<number>(n);
  for (let i = 1; i < n - 1; i++) {
    const [x0, y0] = points[i - 1] as readonly [number, number];
    const [x1, y1] = points[i] as readonly [number, number];
    const [x2, y2] = points[i + 1] as readonly [number, number];
    slopes[i] = middleSlope(x0, y0, x1, y1, x2, y2);
  }
  const [x0, y0] = first;
  const [x1, y1] = points[1] as readonly [number, number];
  slopes[0] = endSlope(x0, y0, x1, y1, slopes[1] as number);
  const [xa, ya] = points[n - 2] as readonly [number, number];
  const [xb, yb] = points[n - 1] as readonly [number, number];
  slopes[n - 1] = endSlope(xa, ya, xb, yb, slopes[n - 2] as number);
  let d = `M${x0},${y0}`;
  for (let i = 1; i < n; i++) {
    const [px, py] = points[i - 1] as readonly [number, number];
    const [cx, cy] = points[i] as readonly [number, number];
    const dx = (cx - px) / 3;
    const t0 = slopes[i - 1] as number;
    const t1 = slopes[i] as number;
    d += `C${px + dx},${py + dx * t0},${cx - dx},${cy - dx * t1},${cx},${cy}`;
  }
  return d;
}

function linear(points: readonly (readonly [number, number])[]) {
  if (points.length === 1) return `M${points[0]?.[0]},${points[0]?.[1]}Z`;
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join('');
}

/**
 * The `d` of a line through `points` in order. A null point is a missing value: the line breaks
 * there, unless `connectNulls` joins across it. A lone point between gaps is a closed dot path, so
 * a round line cap draws it. Canvas takes it as `new Path2D(d)`.
 * @experimental
 */
export function linePath(
  points: readonly Point[],
  options: { curve?: Curve; connectNulls?: boolean } = {},
): string {
  const draw = options.curve === 'monotoneX' ? monotone : linear;
  const runs: (readonly [number, number])[][] = [[]];
  for (const point of points) {
    if (point && Number.isFinite(point[0]) && Number.isFinite(point[1])) runs.at(-1)?.push(point);
    else if (!options.connectNulls && runs.at(-1)?.length) runs.push([]);
  }
  return runs
    .filter(run => run.length)
    .map(draw)
    .join('');
}

/**
 * The `d` of an area between `top` and `bottom` (its baseline, point by point: 0, or the segment
 * below in a stack), closed. A null top or bottom point is a missing value: the area breaks there,
 * unless `connectNulls` joins across it. A run of one point draws nothing.
 * @experimental
 */
export function areaPath(
  top: readonly Point[],
  bottom: readonly Point[],
  options: { curve?: Curve; connectNulls?: boolean } = {},
): string {
  const { curve } = options;
  const runs: number[][] = [[]];
  top.forEach((point, i) => {
    const base = bottom[i];
    const drawn =
      point &&
      base &&
      Number.isFinite(point[0]) &&
      Number.isFinite(point[1]) &&
      Number.isFinite(base[0]) &&
      Number.isFinite(base[1]);
    if (drawn) runs.at(-1)?.push(i);
    else if (!options.connectNulls && runs.at(-1)?.length) runs.push([]);
  });
  return runs
    .filter(run => run.length > 1)
    .map(run => {
      const upper = linePath(
        run.map(i => top[i] ?? null),
        { curve },
      );
      const lower = linePath(run.map(i => bottom[i] ?? null).reverse(), { curve });
      return `${upper}L${lower.slice(1)}Z`;
    })
    .join('');
}
