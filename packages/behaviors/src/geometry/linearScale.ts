// Linear scales and 1-2-5 ticks without a chart library: the same steps as d3-array's `ticks`
// and d3-scale's `nice`, so an axis drawn here matches one drawn by recharts (d3 inside).

/**
 * A continuous scale: a value to a pixel, and back with `invert`.
 * @experimental
 */
export interface LinearScale {
  (value: number): number;
  /** The value at a pixel. */
  invert(px: number): number;
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  /** About `count` round values inside the domain (10 by default). */
  ticks(count?: number): number[];
}

const E10 = Math.sqrt(50);
const E5 = Math.sqrt(10);
const E2 = Math.sqrt(2);

/** The first and last tick as integers and the increment: negative means "divide by". */
function tickSpec(start: number, stop: number, count: number): [number, number, number] {
  const step = (stop - start) / Math.max(0, count);
  const power = Math.floor(Math.log10(step));
  const error = step / 10 ** power;
  const factor = error >= E10 ? 10 : error >= E5 ? 5 : error >= E2 ? 2 : 1;
  let i1: number;
  let i2: number;
  let inc: number;
  // Integers on both sides of the decimal point, so 0.1 + 0.2 never shows as 0.30000000000000004.
  if (power < 0) {
    inc = 10 ** -power / factor;
    i1 = Math.round(start * inc);
    i2 = Math.round(stop * inc);
    if (i1 / inc < start) ++i1;
    if (i2 / inc > stop) --i2;
    inc = -inc;
  } else {
    inc = 10 ** power * factor;
    i1 = Math.round(start / inc);
    i2 = Math.round(stop / inc);
    if (i1 * inc < start) ++i1;
    if (i2 * inc > stop) --i2;
  }
  if (i2 < i1 && count >= 0.5 && count < 2) return tickSpec(start, stop, count * 2);
  return [i1, i2, inc];
}

/** The increment of `tickSpec`: a step, or minus its inverse below 1. */
function tickIncrement(min: number, max: number, count: number) {
  return tickSpec(min, max, count)[2];
}

/**
 * The 1-2-5 step that splits `min`..`max` into about `count` parts, like 20 for 0..100 in 5.
 * @experimental
 */
export function tickStep(min: number, max: number, count: number): number {
  const reverse = max < min;
  const inc = reverse ? tickIncrement(max, min, count) : tickIncrement(min, max, count);
  return (reverse ? -1 : 1) * (inc < 0 ? 1 / -inc : inc);
}

/**
 * About `count` round values from `min` to `max`, both included when round: `niceTicks(0, 100, 5)`
 * is `[0, 20, 40, 60, 80, 100]`.
 * @experimental
 */
export function niceTicks(min: number, max: number, count = 10): number[] {
  if (!(count > 0) || !Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) return [min];
  const reverse = max < min;
  const [i1, i2, inc] = reverse ? tickSpec(max, min, count) : tickSpec(min, max, count);
  if (!(i2 >= i1)) return [];
  const n = i2 - i1 + 1;
  const ticks = Array.from({ length: n }, (_, i) => (inc < 0 ? (i1 + i) / -inc : (i1 + i) * inc));
  return reverse ? ticks.reverse() : ticks;
}

/**
 * `min`..`max` widened to round ends, like `[0, 120]` for 3..117: the domain of a `nice` scale.
 * @experimental
 */
export function niceDomain(min: number, max: number, count = 10): [number, number] {
  let start = Math.min(min, max);
  let stop = Math.max(min, max);
  let previous: number | undefined;
  for (let i = 0; i < 10 && stop > start; i++) {
    const step = tickIncrement(start, stop, count);
    if (step === previous) break;
    if (step > 0) {
      start = Math.floor(start / step) * step;
      stop = Math.ceil(stop / step) * step;
    } else if (step < 0) {
      start = Math.ceil(start * step) / step;
      stop = Math.floor(stop * step) / step;
    } else break;
    previous = step;
  }
  return max < min ? [stop, start] : [start, stop];
}

/**
 * The smallest and the largest value, skipping null, undefined and NaN (missing, never zero);
 * null when there is none.
 * @experimental
 */
export function extent(values: Iterable<number | null | undefined>): [number, number] | null {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (value == null || Number.isNaN(value)) continue;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return min <= max ? [min, max] : null;
}

/**
 * A linear scale from `domain` to `range`: `zero` takes 0 into the domain, `nice` rounds its ends
 * (a number is the tick count to round for), `clamp` keeps pixels inside the range. An empty domain
 * (both ends equal) puts every value in the middle of the range.
 * @experimental
 */
export function linearScale(
  domain: readonly [number, number],
  range: readonly [number, number],
  options: { nice?: boolean | number; zero?: boolean; clamp?: boolean } = {},
): LinearScale {
  let [d0, d1] = domain;
  if (options.zero) {
    d0 = Math.min(d0, 0);
    d1 = Math.max(d1, 0);
  }
  if (options.nice) [d0, d1] = niceDomain(d0, d1, options.nice === true ? 10 : options.nice);
  const [r0, r1] = range;
  const span = d1 - d0;
  const scale = ((value: number) => {
    if (!span) return (r0 + r1) / 2;
    let t = (value - d0) / span;
    if (options.clamp) t = Math.min(1, Math.max(0, t));
    return r0 + t * (r1 - r0);
  }) as LinearScale;
  return Object.assign(scale, {
    invert: (px: number) => (r1 === r0 ? d0 : d0 + ((px - r0) / (r1 - r0)) * span),
    domain: [d0, d1] as const,
    range: [r0, r1] as const,
    ticks: (count = 10) => niceTicks(d0, d1, count),
  });
}
