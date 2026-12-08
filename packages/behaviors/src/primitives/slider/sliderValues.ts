// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The decisions a slider makes, as pure functions of its values and bounds: where each thumb may
// go, what a key does and which thumb a press moves. The thumb pick and the keys follow Ark (zag).

export interface StepRange {
  min: number;
  max: number;
  step: number;
}

export interface SliderRange extends StepRange {
  /** How far Shift+Arrow and Page Up/Down move. */
  largeStep: number;
  /** How many steps apart neighbouring thumbs stay. */
  minStepsBetweenThumbs: number;
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** How many decimals a number has, counting exponents like 1e-7. */
export function decimalsOf(value: number) {
  if (!Number.isFinite(value) || Number.isInteger(value)) return 0;
  const [mantissa = '', exponent] = String(value).toLowerCase().split('e');
  return Math.max(0, (mantissa.split('.')[1] ?? '').length - Number(exponent ?? 0));
}

// Rounding to the step's decimals also drops floating point noise like 0.1 + 0.2.
const precisionOf = (range: StepRange) => Math.max(decimalsOf(range.step), decimalsOf(range.min));
/** Rounds to a number of decimals, which also drops floating point noise like 0.1 + 0.2. */
export const roundTo = (value: number, decimals: number) =>
  Number(value.toFixed(Math.min(decimals, 100)));
// A count of steps without floating point noise.
const stepCount = (distance: number, step: number) => Number((distance / step).toPrecision(15));

/** The highest value on the step grid from `min`: `max` only when the grid lands on it. */
export function maxOnGrid(range: StepRange) {
  if (!(range.step > 0)) return range.max;
  const steps = Math.floor(stepCount(range.max - range.min, range.step));
  return roundTo(range.min + steps * range.step, precisionOf(range));
}

/** The nearest value on the step grid (half-way rounds up), within the bounds. */
export function snapToStep(value: number, range: StepRange) {
  if (!(range.step > 0)) return clamp(value, range.min, range.max);
  const snapped = range.min + Math.round(stepCount(value - range.min, range.step)) * range.step;
  return roundTo(clamp(snapped, range.min, maxOnGrid(range)), precisionOf(range));
}

/**
 * Where one thumb may go: between its neighbours, `minStepsBetweenThumbs × step` apart, and never
 * past the bounds. When the thumbs are too close to keep the gap, the bounds win.
 */
export function thumbBounds(values: readonly number[], index: number, range: SliderRange) {
  const before = index > 0 ? values[index - 1] : undefined;
  const after = values[index + 1];
  const gap = range.minStepsBetweenThumbs * range.step;
  const end = maxOnGrid(range);
  const lower = clamp(before === undefined ? range.min : before + gap, range.min, end);
  const upper = clamp(after === undefined ? end : after - gap, lower, end);
  return { lower, upper };
}

/** Moves one thumb, snapped and kept between its neighbours; the same array when nothing moved. */
export function moveThumb(values: number[], index: number, target: number, range: SliderRange) {
  const { lower, upper } = thumbBounds(values, index, range);
  const next = clamp(snapToStep(target, range), lower, upper);
  if (next === values[index]) return values;
  const result = values.slice();
  result[index] = next;
  return result;
}

/** Where a value sits between the bounds, from 0 to 100. */
export function percentOf(value: number, range: StepRange) {
  if (!(range.max > range.min)) return 0;
  const percent =
    ((clamp(value, range.min, range.max) - range.min) / (range.max - range.min)) * 100;
  return Math.round(percent * 1e4) / 1e4;
}

/** Where a point falls along a box, from 0 at its start to 1 at its end: left to right, or bottom to top. */
export function fractionAlong(
  point: { x: number; y: number },
  box: { left: number; top: number; width: number; height: number },
  vertical: boolean,
) {
  const fraction = vertical
    ? (box.top + box.height - point.y) / box.height
    : (point.x - box.left) / box.width;
  return Number.isFinite(fraction) ? clamp(fraction, 0, 1) : 0;
}

/**
 * The thumb a press at `value` moves (zag `getClosestIndex`): the nearest, a tie going to the
 * higher index. Stacked at `max`, the lowest of the stack, the only one that can move
 * (zag `selectMovableThumb`).
 */
export function closestThumb(values: readonly number[], value: number, max: number) {
  let index = 0;
  let distance = Number.POSITIVE_INFINITY;
  values.forEach((thumb, at) => {
    const next = Math.abs(thumb - value);
    if (next <= distance) {
      distance = next;
      index = at;
    }
  });
  return movableThumb(values, index, max);
}

/** A thumb stacked at `max` can only move down, so the lowest of its stack moves (zag `selectMovableThumb`). */
export function movableThumb(values: readonly number[], index: number, max: number) {
  return values[index] === max ? values.indexOf(max) : index;
}

/**
 * zag `snapValueToStep`: the value on the `step` grid counted from `base`, half-way going up (away
 * from the base); below the base, the base; past `top`, the last grid value under it.
 */
export function snapFrom(value: number, base: number, top: number, step: number) {
  const decimals = decimalsOf(step);
  const remainder = (value - base) % step;
  let snapped =
    Math.abs(remainder) * 2 >= step
      ? value + Math.sign(remainder) * (step - Math.abs(remainder))
      : value - remainder;
  snapped = roundTo(snapped, decimals);
  if (snapped < base) snapped = base;
  else if (snapped > top) {
    const steps = Math.floor(stepCount(top - base, step));
    const last = base + steps * step;
    snapped = steps <= 0 || last < base ? top : last;
  }
  return roundTo(snapped, decimals);
}

/**
 * zag `normalize`, which Ark applies to a controlled and a default value: each value snapped onto
 * the step grid from its lower neighbour (`minStepsBetweenThumbs × step` above it, else `min`) and
 * kept under its upper one, so `1 + 0.1 + 0.1` shows as 1.2.
 * @stable
 */
export function normalizeValues(
  values: readonly number[],
  range: Omit<SliderRange, 'largeStep'>,
): number[] {
  const gap = range.minStepsBetweenThumbs * range.step;
  return values.map((value, i) => {
    const lower = i === 0 ? range.min : (values[i - 1] ?? range.min) + gap;
    const upper = i === values.length - 1 ? range.max : (values[i + 1] ?? range.max) - gap;
    const snapped = range.step > 0 ? snapFrom(value, lower, upper, range.step) : value;
    return clamp(snapped, lower, upper);
  });
}

/**
 * What a key does to a thumb's value, or `null` for a key the slider leaves alone (Ark): only the
 * arrows along the orientation step, Shift takes the large step like Page Up/Down (Ctrl, Meta and
 * Alt don't change the step size), Home and End go to the thumb's own bounds. A step lands on its own grid,
 * counted from `base` (the thumb below, else `min`) up to `top` (the thumb above, else `max`),
 * as zag does: 63 Page Up is 70.
 */
export function keyTarget(
  key: string,
  { shiftKey = false }: { shiftKey?: boolean },
  value: number,
  bounds: { lower: number; upper: number },
  range: SliderRange,
  orientation: 'horizontal' | 'vertical',
  base = range.min,
  top = range.max,
) {
  const [up, down] =
    orientation === 'vertical' ? ['ArrowUp', 'ArrowDown'] : ['ArrowRight', 'ArrowLeft'];
  if (key === 'Home') return bounds.lower;
  if (key === 'End') return bounds.upper;
  const large = key === 'PageUp' || key === 'PageDown';
  const direction =
    key === up || key === 'PageUp' ? 1 : key === down || key === 'PageDown' ? -1 : 0;
  if (!direction) return null;
  const step = large || shiftKey ? range.largeStep : range.step;
  if (!(step > 0)) return clamp(value + direction, range.min, range.max);
  return snapFrom(value + direction * step, base, top, step);
}
