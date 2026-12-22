// Bands and points by index, as d3-scale's `scaleBand` and `scalePoint` lay them out, but keyed by
// a column's index, so they plug into a chart model's addresses.

/**
 * Evenly spaced bands (or points) by index: `scale(i)` is the start of band `i`.
 * @experimental
 */
export interface BandScale {
  (index: number): number;
  /** The width of a band; 0 for a `pointScale`. */
  readonly bandwidth: number;
  /** The distance from one band's start to the next one's. */
  readonly step: number;
  /** The middle of band `index`. */
  center(index: number): number;
  /** The band nearest a pixel, clamped to the first and the last: the pointer's hit-test. -1 when there are none. */
  indexAt(px: number): number;
}

/**
 * `count` bands across `range`, `paddingInner` (0..1 of a step) between them and `paddingOuter`
 * (in steps) at the ends; `align` (0..1) places the leftover space. A reversed range counts from its
 * end.
 * @experimental
 */
export function bandScale(
  count: number,
  range: readonly [number, number],
  options: { paddingInner?: number; paddingOuter?: number; align?: number } = {},
): BandScale {
  const { paddingInner = 0, paddingOuter = 0, align = 0.5 } = options;
  const n = Math.max(0, Math.floor(count));
  const [r0, r1] = range;
  const reverse = r1 < r0;
  const lo = Math.min(r0, r1);
  const hi = Math.max(r0, r1);
  const inner = Math.min(1, Math.max(0, paddingInner));
  const step = (hi - lo) / Math.max(1, n - inner + paddingOuter * 2);
  const first = lo + (hi - lo - step * (n - inner)) * align;
  const bandwidth = step * (1 - inner);
  const scale = ((index: number) => first + step * (reverse ? n - 1 - index : index)) as BandScale;
  return Object.assign(scale, {
    bandwidth,
    step,
    center: (index: number) => scale(index) + bandwidth / 2,
    indexAt: (px: number) => {
      if (!n) return -1;
      const at = Math.round((px - first - bandwidth / 2) / (step || 1));
      const clamped = Math.min(n - 1, Math.max(0, at));
      return reverse ? n - 1 - clamped : clamped;
    },
  });
}

/**
 * `count` points across `range`, `padding` (in steps) at the ends: one point alone sits in the
 * middle. The `bandScale` of a line chart's x.
 * @experimental
 */
export function pointScale(
  count: number,
  range: readonly [number, number],
  options: { padding?: number } = {},
): BandScale {
  return bandScale(count, range, { paddingInner: 1, paddingOuter: options.padding ?? 0 });
}
