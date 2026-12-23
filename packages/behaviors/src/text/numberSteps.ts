// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Bounds, steps, scales and one keyboard map every numeric control shares: clamping, snapping to a
// step without floating point drift, stepping by a key's move, scrubbing onto snap points, wrapping
// around a loop, and mapping values to positions. From `foundation/number/{steps,scale,keys}.ts`
// in one file. Pure, so it runs on the server too.
import { isComposing } from '../kernel/events';

/**
 * Keeps a value between `min` and `max`.
 * @experimental
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * How many decimals a number has, counting exponents like 1e-7.
 * @experimental
 */
export function decimalsOf(value: number): number {
  if (!Number.isFinite(value) || Number.isInteger(value)) return 0;
  const [mantissa = '', exponent] = String(value).toLowerCase().split('e');
  const decimals = (mantissa.split('.')[1] ?? '').length;
  return Math.max(0, decimals - Number(exponent ?? 0));
}

/**
 * Rounds to a number of decimals, which also drops floating point noise like 0.1 + 0.2.
 * @experimental
 */
export function roundTo(value: number, decimals: number): number {
  return Number(value.toFixed(Math.min(decimals, 100)));
}

// A count of steps without floating point noise. Noise grows with magnitude, so it's cut by
// significant digits: 123456788.99999999 is 123456789. Doubles hold 15 digits exactly, so
// 98765432101.23 still counts its cents.
const stepCount = (distance: number, step: number) => Number((distance / step).toPrecision(15));

/**
 * The bounds and step every numeric control shares. The step grid starts at `min` when it's
 * finite, and at 0 otherwise.
 * @experimental
 */
export type StepRange = { min: number; max: number; step: number };

// The step grid starts at `min` when it's finite, like a native range input, and at 0 otherwise.
const stepBase = (range: StepRange) => (Number.isFinite(range.min) ? range.min : 0);

const precisionOf = (range: StepRange) =>
  Math.max(decimalsOf(range.step), decimalsOf(stepBase(range)));

/**
 * The highest value on the step grid, which is `max` only when the grid lands on it, like 9 for
 * `{ min: 1, max: 10, step: 2 }`.
 * @experimental
 */
export function maxOnGrid(range: StepRange): number {
  if (!Number.isFinite(range.max) || !(range.step > 0)) return range.max;
  const base = stepBase(range);
  const steps = Math.floor(stepCount(range.max - base, range.step));
  return roundTo(base + steps * range.step, precisionOf(range));
}

/**
 * A value on the step grid, rounded with `round`; not bounded.
 * @experimental
 */
export function onGrid(
  value: number,
  range: StepRange,
  round: (steps: number) => number = Math.round,
): number {
  if (!(range.step > 0)) return value;
  const base = stepBase(range);
  return roundTo(
    base + round(stepCount(value - base, range.step)) * range.step,
    precisionOf(range),
  );
}

/**
 * The nearest value on the step grid (half-way rounds up), within the bounds.
 * @experimental
 */
export function snapToStep(value: number, range: StepRange): number {
  if (!(range.step > 0)) return clamp(value, range.min, range.max);
  return roundTo(clamp(onGrid(value, range), range.min, maxOnGrid(range)), precisionOf(range));
}

/**
 * The value `steps` steps away on the grid, within the bounds; negative steps go down. A value off
 * the grid moves to the grid first, so 1.5 steps up to 2, like `stepUp()`.
 * @experimental
 */
export function stepValue(value: number, steps: number, range: StepRange): number {
  if (!(range.step > 0)) return clamp(value + steps, range.min, range.max);
  const base = stepBase(range);
  const position = stepCount(value - base, range.step);
  const from = Number.isInteger(position)
    ? position
    : steps > 0
      ? Math.floor(position)
      : Math.ceil(position);
  const next = base + (from + steps) * range.step;
  return roundTo(clamp(next, range.min, maxOnGrid(range)), precisionOf(range));
}

/**
 * Wraps a value into the loop from `min` up to `max`, like an angle into 0 to 360 or an index
 * around a carousel: `wrap(370, 0, 360)` is 10.
 * @experimental
 */
export function wrap(value: number, min: number, max: number): number {
  const span = max - min;
  if (!(span > 0)) return min;
  return ((((value - min) % span) + span) % span) + min;
}

/**
 * What a key or a gesture asks of a number: steps in a direction, by the step, the large step or
 * the small one, or a bound. `stepFromKey` reads one from a key.
 * @experimental
 */
export type NumberMove =
  | { direction: 1 | -1; size: 'step' | 'large' | 'small' }
  | { bound: 'min' | 'max' };

/**
 * Values a scrub lands on when it comes close, like a timeline's chapters or keyframes.
 * @experimental
 */
export type NumberSnap = {
  /** The values to land on. */
  points: readonly number[];
  /** How close a value comes before it lands on a point, in the range's units. */
  threshold: number;
};

/**
 * A step range with the larger and smaller steps a move can ask for, and the points it snaps to.
 * @experimental
 */
export type NumberRange = StepRange & {
  /** What Shift and Page Up and Down move by. @defaultValue ten steps */
  largeStep?: number;
  /** What Alt moves by, on a grid of its own. @defaultValue the step */
  smallStep?: number;
  /** Points `scrubTo` and `stepBy` land on when they come close. */
  snap?: NumberSnap;
};

// A step, large step or small step on the grid, without snap points.
function stepOnGrid(
  value: number,
  move: { direction: 1 | -1; size: 'step' | 'large' | 'small' },
  range: NumberRange,
) {
  if (move.size === 'large') {
    return snapToStep(
      clamp(value + move.direction * (range.largeStep ?? range.step * 10), range.min, range.max),
      range,
    );
  }
  if (move.size === 'small' && range.smallStep) {
    return stepValue(value, move.direction, { ...range, step: range.smallStep });
  }
  return stepValue(value, move.direction, range);
}

/**
 * The value a move lands on: a step on the grid, a large step snapped back to it, a small step on
 * its own grid, or a bound, where `max` is the highest value on the grid. With `range.snap`, a
 * step stops at the first point it reaches ahead, and leaves the point it's on freely;
 * `{ snap: false }` steps past them.
 * @experimental
 */
export function stepBy(
  value: number,
  move: NumberMove,
  range: NumberRange,
  { snap = true }: { snap?: boolean } = {},
): number {
  if ('bound' in move) return move.bound === 'min' ? range.min : maxOnGrid(range);
  const next = stepOnGrid(value, move, range);
  if (!snap || !range.snap) return next;
  const { points, threshold } = range.snap;
  const direction = move.direction;
  let stop: number | undefined;
  for (const point of points) {
    const ahead = (point - value) * direction > 0;
    const reached = (next + direction * threshold - point) * direction >= 0;
    if (ahead && reached && (stop === undefined || (point - stop) * direction < 0)) stop = point;
  }
  return stop === undefined ? next : clamp(stop, range.min, range.max);
}

/**
 * Where a scrub is: its `value`, and the snap `point` it's pulled to, or undefined when it's on
 * its own, so a release can commit `point ?? value`.
 * @experimental
 */
export type NumberScrub = { value: number; point: number | undefined };

/**
 * Where a value lands in a range: on the nearest of `range.snap`'s points within its threshold,
 * or else on the step grid within the bounds. `{ snap: false }` ignores the points, like for typed
 * numbers or while Cmd is held, and keeps the grid; a range with a step of 0 keeps values exactly.
 *
 * With `ease`, a value near a point moves toward it instead of jumping there: not at all at the
 * threshold, faster as it closes in, and onto the point at the end. `true` pulls in proportion to
 * closeness, from 0 at the threshold to 1 on the point; pass a curve over closeness to change it.
 * @experimental
 */
export function scrubTo(
  value: number,
  range: NumberRange,
  { snap = true, ease }: { snap?: boolean; ease?: boolean | ((closeness: number) => number) } = {},
): NumberScrub {
  let nearest: number | undefined;
  const threshold = range.snap?.threshold ?? 0;
  if (snap && range.snap) {
    for (const point of range.snap.points) {
      if (
        Math.abs(point - value) <= threshold &&
        (nearest === undefined || Math.abs(point - value) < Math.abs(nearest - value))
      ) {
        nearest = point;
      }
    }
  }
  if (nearest === undefined) return { value: snapToStep(value, range), point: undefined };
  const point = clamp(nearest, range.min, range.max);
  if (!ease || !(threshold > 0)) return { value: point, point };
  const closeness = 1 - Math.abs(point - value) / threshold;
  const pull = ease === true ? closeness : ease(closeness);
  return { value: clamp(value + (point - value) * pull, range.min, range.max), point };
}

/**
 * How positions map to values: evenly (`"linear"`), by ratio (`"log"`, for volume, frequency or
 * zoom, with a positive `min`), or through your own `to` and `from`, which map values into an even
 * space and back.
 * @experimental
 */
export type NumberScale =
  | 'linear'
  | 'log'
  | { to: (value: number) => number; from: (position: number) => number };

const scales = {
  linear: { to: (value: number) => value, from: (position: number) => position },
  log: { to: Math.log, from: Math.exp },
};

/**
 * Where a value sits between `min` and `max`, from 0 to 1, along a scale: how far to fill a
 * progress bar or place a slider's thumb. Values outside the bounds sit at an end.
 * @experimental
 */
export function fractionOf(
  value: number,
  range: { min: number; max: number },
  scale: NumberScale = 'linear',
): number {
  const { to } = typeof scale === 'string' ? scales[scale] : scale;
  const low = to(range.min);
  const fraction = (to(clamp(value, range.min, range.max)) - low) / (to(range.max) - low);
  return Number.isFinite(fraction) ? clamp(fraction, 0, 1) : 0;
}

/**
 * The value at a fraction from 0 to 1 between `min` and `max`, along a scale, like where a press
 * on a track lands. Unsnapped; `scrubTo` puts it on the grid.
 * @experimental
 */
export function valueAt(
  fraction: number,
  range: { min: number; max: number },
  scale: NumberScale = 'linear',
): number {
  const { to, from } = typeof scale === 'string' ? scales[scale] : scale;
  const low = to(range.min);
  return clamp(from(low + clamp(fraction, 0, 1) * (to(range.max) - low)), range.min, range.max);
}

/**
 * How a numeric control lays out and which arrows it takes.
 * @experimental
 */
export type NumberKeyOptions = {
  /** Which way the control runs. Right to left flips Left and Right only on a horizontal one. @defaultValue "horizontal" */
  orientation?: 'horizontal' | 'vertical';
  /** The control's direction, like `getComputedStyle(el).direction`. @defaultValue "ltr" */
  dir?: 'ltr' | 'rtl';
  /**
   * Which arrows step. `"vertical"` leaves Left and Right to a text caret, as a number field does,
   * and `"horizontal"` leaves Up and Down to the page. @defaultValue "all"
   */
  arrows?: 'all' | 'horizontal' | 'vertical';
};

/**
 * The move a key asks of a numeric control (the APG slider and spinbutton keys), or null for keys
 * it leaves alone. Up and Right step up, Down and Left step down, Shift takes the large step and
 * Alt the small one; Page Up and Down take the large step; Home and End go to the bounds. Ctrl and
 * Cmd are the caller's to check. A key an input method is composing with is null too.
 * @experimental
 */
export function stepFromKey(
  event: { key: string; shiftKey?: boolean; altKey?: boolean } & Parameters<typeof isComposing>[0],
  { orientation = 'horizontal', dir = 'ltr', arrows = 'all' }: NumberKeyOptions = {},
): NumberMove | null {
  if (isComposing(event)) return null;
  if (event.key === 'Home') return { bound: 'min' };
  if (event.key === 'End') return { bound: 'max' };
  if (event.key === 'PageUp' || event.key === 'PageDown') {
    return { direction: event.key === 'PageUp' ? 1 : -1, size: 'large' };
  }
  const flipped = dir === 'rtl' && orientation === 'horizontal';
  const vertical =
    arrows === 'horizontal' ? 0 : event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
  const horizontal =
    arrows === 'vertical'
      ? 0
      : event.key === 'ArrowRight'
        ? flipped
          ? -1
          : 1
        : event.key === 'ArrowLeft'
          ? flipped
            ? 1
            : -1
          : 0;
  const direction = vertical || horizontal;
  if (!direction) return null;
  return {
    direction,
    size: event.shiftKey ? 'large' : event.altKey ? 'small' : 'step',
  };
}
