// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The physics under a drawer's sheet and a carousel, and which way a stroke points: an analytic
// spring, release velocity by least squares, the iOS rubber band, where a fling coasts to, and the
// wedge a stroke points into. From `foundation/motion/{spring,velocity,rubber-band,projection,
// sector}.ts` in one file. Positions are in px, times in ms and velocities in px/ms. Pure.

/**
 * A spring's position and velocity at `t` ms, as closures over its coefficients.
 * @experimental
 */
export type SpringSolver = { position(t: number): number; velocity(t: number): number };

// Solves x'' = −ω²x − 2ζωx' for a start displacement (position − target) and velocity.
/**
 * A damped spring from `displacement` px away from its target with `velocity` px/ms:
 * `position(t)` and `velocity(t)` at `t` ms, so a frame loop samples it with no allocation.
 * `response` is the period in seconds (like SwiftUI), `dampingRatio` 1 for no bounce, below 1 to
 * bounce.
 * @experimental
 */
export function solveSpring(
  response: number,
  dampingRatio: number,
  displacement: number,
  velocity: number,
): SpringSolver {
  const omega = (2 * Math.PI) / (response * 1000);
  const zeta = dampingRatio;
  if (Math.abs(zeta - 1) < 1e-6) return criticallyDamped(omega, displacement, velocity);
  if (zeta < 1) return underdamped(omega, zeta, displacement, velocity);
  return overdamped(omega, zeta, displacement, velocity);
}

function underdamped(omega: number, zeta: number, x0: number, v0: number): SpringSolver {
  const decay = zeta * omega;
  const damped = omega * Math.sqrt(1 - zeta * zeta);
  const b = (v0 + decay * x0) / damped;
  return {
    position: t => Math.exp(-decay * t) * (x0 * Math.cos(damped * t) + b * Math.sin(damped * t)),
    velocity: t => {
      const cos = Math.cos(damped * t);
      const sin = Math.sin(damped * t);
      return (
        Math.exp(-decay * t) * ((b * damped - decay * x0) * cos - (x0 * damped + decay * b) * sin)
      );
    },
  };
}

function criticallyDamped(omega: number, x0: number, v0: number): SpringSolver {
  const b = v0 + omega * x0;
  return {
    position: t => Math.exp(-omega * t) * (x0 + b * t),
    velocity: t => Math.exp(-omega * t) * (b - omega * (x0 + b * t)),
  };
}

function overdamped(omega: number, zeta: number, x0: number, v0: number): SpringSolver {
  const root = Math.sqrt(zeta * zeta - 1);
  const fast = -omega * (zeta + root);
  const slow = -omega * (zeta - root);
  const slowWeight = (v0 - fast * x0) / (slow - fast);
  const fastWeight = x0 - slowWeight;
  return {
    position: t => slowWeight * Math.exp(slow * t) + fastWeight * Math.exp(fast * t),
    velocity: t => slowWeight * slow * Math.exp(slow * t) + fastWeight * fast * Math.exp(fast * t),
  };
}

/**
 * The first time, in ms, when the spring is within `positionTolerance` px of rest and slower than
 * `velocityTolerance` px/ms. Checking both skips the zero crossings of a bouncing spring.
 * @experimental
 */
export function settleTime(
  solver: SpringSolver,
  { positionTolerance = 0.5, velocityTolerance = 0.02, step = 1, limit = 10_000 } = {},
): number {
  for (let t = 0; t <= limit; t += step) {
    if (
      Math.abs(solver.position(t)) <= positionTolerance &&
      Math.abs(solver.velocity(t)) <= velocityTolerance
    ) {
      return t;
    }
  }
  return limit;
}

/**
 * A CSS `linear()` easing that replays the spring from `from` to `to`, sampled every `step` ms,
 * for a Web Animation of `duration` ms. Progress overshoots past 1 when the spring bounces.
 * @experimental
 */
export function springLinearEasing(
  solver: SpringSolver,
  from: number,
  to: number,
  duration: number,
  step = 1000 / 120,
): string {
  const distance = to - from;
  // No distance, no progress to ease. Callers sample positions instead.
  if (Math.abs(distance) < 1e-6) return 'linear';
  const stops: string[] = [];
  for (let t = 0; t < duration; t += step) {
    stops.push(String(Math.round((1 + solver.position(t) / distance) * 10_000) / 10_000));
  }
  stops.push('1');
  return `linear(${stops.join(', ')})`;
}

// Release velocity: least squares over recent samples, degree 2 (Android's `VelocityTracker` and
// Flutter default to it), degree 1 with fewer than four samples, since three fit exactly and a hard
// deceleration between them can flip the end slope's sign. The horizon is 70ms: a slow drag that
// ends in a 50ms flick reads closer to its flick than over 100ms.
const trackerDefaults = { horizon: 70, staleAfter: 40, maxSpeed: 8, capacity: 20 };

/**
 * Options of `createVelocityTracker`.
 * @experimental
 */
export type VelocityTrackerOptions = {
  /** How far back samples count, in ms before the newest. @defaultValue 70 */
  horizon?: number;
  /** How old the newest sample can be, in ms, before the pointer counts as stopped and reads 0. @defaultValue 40 */
  staleAfter?: number;
  /** The fastest the tracker reads, in px/ms either way. @defaultValue 8 */
  maxSpeed?: number;
  /** How many samples it keeps. @defaultValue 20, enough for the horizon at 240 Hz */
  capacity?: number;
};

/**
 * The slope at the newest of `times` (ascending, ms) and `positions` (px): a quadratic least
 * squares fit from four samples, a line below that, 0 below two. In px/ms.
 * @experimental
 */
export function leastSquaresVelocity(
  times: ArrayLike<number>,
  positions: ArrayLike<number>,
  start = 0,
  end = times.length,
): number {
  const count = end - start;
  if (count < 2) return 0;
  if (count < 4) return linearSlope(times, positions, start, end);
  const newest = times[end - 1] ?? 0;
  // Normal equations for x = a + b·t + c·t², with t relative to the newest sample.
  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  let s3 = 0;
  let s4 = 0;
  let x0 = 0;
  let x1 = 0;
  let x2 = 0;
  for (let index = start; index < end; index++) {
    const t = (times[index] ?? 0) - newest;
    const x = positions[index] ?? 0;
    const t2 = t * t;
    s0 += 1;
    s1 += t;
    s2 += t2;
    s3 += t2 * t;
    s4 += t2 * t2;
    x0 += x;
    x1 += x * t;
    x2 += x * t2;
  }
  // Cramer's rule for the b coefficient of the 3×3 system.
  const determinant =
    s0 * (s2 * s4 - s3 * s3) - s1 * (s1 * s4 - s3 * s2) + s2 * (s1 * s3 - s2 * s2);
  if (Math.abs(determinant) < 1e-9) return linearSlope(times, positions, start, end);
  const numerator = s0 * (x1 * s4 - s3 * x2) - x0 * (s1 * s4 - s3 * s2) + s2 * (s1 * x2 - x1 * s2);
  return numerator / determinant;
}

function linearSlope(
  times: ArrayLike<number>,
  positions: ArrayLike<number>,
  start: number,
  end: number,
) {
  const count = end - start;
  let meanTime = 0;
  let meanPosition = 0;
  for (let index = start; index < end; index++) {
    meanTime += (times[index] ?? 0) / count;
    meanPosition += (positions[index] ?? 0) / count;
  }
  let covariance = 0;
  let variance = 0;
  for (let index = start; index < end; index++) {
    const dt = (times[index] ?? 0) - meanTime;
    covariance += dt * ((positions[index] ?? 0) - meanPosition);
    variance += dt * dt;
  }
  return variance > 0 ? covariance / variance : 0;
}

/**
 * Measures release velocity along one axis.
 * @experimental
 */
export interface VelocityTracker {
  /** Adds a sample: a pointer's position along the axis at `time`, like a move event's `timeStamp`. */
  add(time: number, position: number): void;
  /** The speed at `now` from the recent samples, in px/ms, or 0 when the newest is older than `staleAfter`. */
  velocity(now: number): number;
  /** Forgets every sample, so the next gesture starts fresh. */
  reset(): void;
}

/**
 * Release velocity along one axis, the way a drawer measures a flick: `add(time, position)` on each
 * move, then `velocity(now)` on release, in px/ms. A pointer that stopped before letting go reads
 * 0. Track x and y with one tracker each. Samples live in a fixed ring, so moves allocate nothing.
 * @experimental
 */
export function createVelocityTracker(options: VelocityTrackerOptions = {}): VelocityTracker {
  const { horizon, staleAfter, maxSpeed, capacity } = { ...trackerDefaults, ...options };
  const times = new Float64Array(capacity);
  const positions = new Float64Array(capacity);
  const windowTimes = new Float64Array(capacity);
  const windowPositions = new Float64Array(capacity);
  let count = 0;
  let newestIndex = -1;
  return {
    add(time, position) {
      if (count > 0 && time <= (times[newestIndex] ?? 0)) return;
      newestIndex = (newestIndex + 1) % capacity;
      times[newestIndex] = time;
      positions[newestIndex] = position;
      count = Math.min(count + 1, capacity);
    },
    velocity(now) {
      if (count < 2) return 0;
      const newest = times[newestIndex] ?? 0;
      if (now - newest > staleAfter) return 0;
      let windowCount = 0;
      for (let age = count - 1; age >= 0; age--) {
        const index = (newestIndex - age + capacity) % capacity;
        if (newest - (times[index] ?? 0) > horizon) continue;
        windowTimes[windowCount] = times[index] ?? 0;
        windowPositions[windowCount] = positions[index] ?? 0;
        windowCount++;
      }
      const fitted = leastSquaresVelocity(windowTimes, windowPositions, 0, windowCount);
      return Math.max(-maxSpeed, Math.min(maxSpeed, fitted));
    },
    reset() {
      count = 0;
      newestIndex = -1;
    },
  };
}

// UIScrollView's rubber band: x px of travel past an edge shows as (1 − 1 / (x·c / d + 1))·d,
// which approaches but never reaches d.
const iosRubberBandCoefficient = 0.55;

/**
 * How far something dragged `overshoot` px past an edge shows, resisting more the further it goes,
 * like iOS: it approaches `dimension` but never reaches it. `coefficient` is UIScrollView's 0.55.
 * @experimental
 */
export function rubberBand(
  overshoot: number,
  dimension: number,
  coefficient = iosRubberBandCoefficient,
): number {
  if (overshoot <= 0) return 0;
  return (1 - 1 / ((overshoot * coefficient) / dimension + 1)) * dimension;
}

/**
 * The travel that shows as `shown` on `rubberBand`'s curve, so a drag that starts inside the band
 * picks the element up where it is.
 * @experimental
 */
export function rubberBandInverse(
  shown: number,
  dimension: number,
  coefficient = iosRubberBandCoefficient,
): number {
  if (shown <= 0) return 0;
  const ratio = Math.min(shown / dimension, 0.999999);
  return ((1 / (1 - ratio) - 1) * dimension) / coefficient;
}

/**
 * `rubberBand`'s slope at `overshoot`: a release inside the band hands a spring the finger's
 * velocity times this, so the speed doesn't jump.
 * @experimental
 */
export function rubberBandSlope(
  overshoot: number,
  dimension: number,
  coefficient = iosRubberBandCoefficient,
): number {
  if (overshoot <= 0) return 1;
  const base = (overshoot * coefficient) / dimension + 1;
  return coefficient / (base * base);
}

// UIScrollView decelerates by a fixed rate per millisecond, so a release at v px/ms travels
// v·r/(1 − r) before it stops (WWDC18 803). 0.998 is `.normal`, 0.99 is `.fast`.
/**
 * How far something thrown at `velocity` px/ms travels before it stops, slowing by `rate` per ms,
 * like 0.998 for a scroll view.
 * @experimental
 */
export function projectDistance(velocity: number, rate: number): number {
  return (velocity * rate) / (1 - rate);
}

/**
 * The index of the candidate nearest `value`, the first on a tie.
 * @experimental
 */
export function nearestIndex(candidates: readonly number[], value: number): number {
  let best = 0;
  for (let index = 1; index < candidates.length; index++) {
    if (Math.abs((candidates[index] ?? 0) - value) < Math.abs((candidates[best] ?? 0) - value)) {
      best = index;
    }
  }
  return best;
}

// The first candidate strictly past `extent` in `direction`, or -1.
function firstBeyond(candidates: readonly number[], extent: number, direction: number) {
  if (direction > 0) return candidates.findIndex(candidate => candidate > extent + 0.5);
  for (let index = candidates.length - 1; index >= 0; index--) {
    if ((candidates[index] ?? 0) < extent - 0.5) return index;
  }
  return -1;
}

/**
 * The index of the candidate extent a release settles on. `candidates` are ascending extents, 0
 * among them when the sheet can be dismissed; `velocity` is px/ms, positive when growing. Below
 * `minFlingVelocity` the nearest wins; a faster fling goes where it would coast to, at least one
 * candidate on, and with `skipSnapPoints: false` at most one.
 * @experimental
 */
export function chooseSnapTarget(input: {
  /** The extent at release, in px. */
  extent: number;
  /** px/ms, positive toward a larger extent. */
  velocity: number;
  /** Ascending resting extents, in px. */
  candidates: readonly number[];
  /** Per-millisecond deceleration for the projection. @defaultValue 0.99 */
  rate?: number;
  /** Below this speed, in px/ms, the nearest candidate wins. @defaultValue 0.5 */
  minFlingVelocity?: number;
  /** Whether a fling can pass over a candidate. @defaultValue true */
  skipSnapPoints?: boolean;
}): number {
  const {
    extent,
    velocity,
    candidates,
    rate = 0.99,
    minFlingVelocity = 0.5,
    skipSnapPoints = true,
  } = input;
  if (Math.abs(velocity) < minFlingVelocity) return nearestIndex(candidates, extent);
  const projected = extent + projectDistance(velocity, rate);
  const nextInDirection = firstBeyond(candidates, extent, Math.sign(velocity));
  let target = nearestIndex(candidates, projected);
  const value = candidates[target] ?? 0;
  const isBehind = velocity > 0 ? value <= extent + 0.5 : value >= extent - 0.5;
  if (isBehind && nextInDirection !== -1) target = nextInDirection;
  if (!skipSnapPoints && nextInDirection !== -1) {
    target = velocity > 0 ? Math.min(target, nextInDirection) : Math.max(target, nextInDirection);
  }
  return target;
}

/**
 * The wedge a stroke points into, from 0 to `count - 1`, clockwise from the top (or from `start`
 * turns), or `-1` while it's within `deadZone` px of the center (default 18). Each wedge is
 * centered on its direction: with four, 0 is up, 1 right, 2 down, 3 left. For a radial or marking
 * menu, or a swipe that means one thing one way and another the other.
 *
 * ```ts
 * sectorOf(30, -2, 4); // 1, right
 * sectorOf(3, 4, 8); // -1, too short to point anywhere
 * ```
 * @experimental
 */
export function sectorOf(
  dx: number,
  dy: number,
  count: number,
  options: { deadZone?: number; start?: number } = {},
): number {
  if (count < 1 || Math.hypot(dx, dy) < (options.deadZone ?? 18)) return -1;
  const turn = (Math.atan2(dx, -dy) / (2 * Math.PI) - (options.start ?? 0) + 2) % 1;
  return Math.round(turn * count) % count;
}
