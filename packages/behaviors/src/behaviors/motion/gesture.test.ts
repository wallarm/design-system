// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// `test/gesture/{spring,velocity,rubber-band,projection}.test.ts`, plus `sectorOf`'s doc examples.
import { describe, expect, it } from '@rstest/core';

import {
  chooseSnapTarget,
  createVelocityTracker,
  leastSquaresVelocity,
  projectDistance,
  rubberBand,
  rubberBandInverse,
  rubberBandSlope,
  type SpringSolver,
  sectorOf,
  settleTime,
  solveSpring,
  springLinearEasing,
} from './gesture';

describe('spring', () => {
  it.each([0.6, 1, 1.4])('with damping %f it starts at its displacement and velocity', ratio => {
    const solver = solveSpring(0.4, ratio, 200, -3);
    expect(solver.position(0)).toBeCloseTo(200, 9);
    expect(solver.velocity(0)).toBeCloseTo(-3, 9);
  });

  it.each([0.6, 1, 1.4])(
    'with damping %f its velocity is the derivative of its position',
    ratio => {
      const solver = solveSpring(0.4, ratio, 200, -3);
      for (const t of [10, 120, 333]) {
        const numeric = (solver.position(t + 0.001) - solver.position(t - 0.001)) / 0.002;
        expect(solver.velocity(t)).toBeCloseTo(numeric, 5);
      }
    },
  );

  it('a 500px critically damped move with response 0.5 settles in about 0.735s', () => {
    expect(settleTime(solveSpring(0.5, 1, 500, 0))).toBeGreaterThan(700);
    expect(settleTime(solveSpring(0.5, 1, 500, 0))).toBeLessThan(760);
  });

  it("an underdamped spring overshoots and a critically damped one doesn't", () => {
    const minimum = (solver: SpringSolver) =>
      Math.min(...Array.from({ length: 1000 }, (_, t) => solver.position(t)));
    expect(minimum(solveSpring(0.5, 0.7, 500, 0))).toBeLessThan(-1);
    expect(minimum(solveSpring(0.5, 1, 500, 0))).toBeGreaterThanOrEqual(0);
  });

  it('the linear() easing runs from 0 to 1', () => {
    const solver = solveSpring(0.5, 1, -300, 0);
    const easing = springLinearEasing(solver, 0, 300, settleTime(solver));
    expect(easing.startsWith('linear(0, ')).toBe(true);
    expect(easing.endsWith(', 1)')).toBe(true);
  });

  it('a spring that starts at its target has no progress to ease, so the easing is plain linear', () => {
    expect(springLinearEasing(solveSpring(0.34, 0.88, 0, -1), 200, 200, 600)).toBe('linear');
  });
});

describe('velocity', () => {
  // A deterministic jitter of ±0.25px, the size of touch quantization noise.
  const jitter = (index: number) => (((index * 7919) % 11) / 10 - 0.5) * 0.5;

  // Feeds `position(t)` sampled every 1000/rate ms until `end` and returns the velocity at `end`.
  function sampledVelocity(position: (t: number) => number, rate: number, end: number) {
    const tracker = createVelocityTracker();
    const interval = 1000 / rate;
    const count = Math.round(end / interval);
    for (let index = 0; index <= count; index++) {
      tracker.add(index * interval, position(index * interval) + jitter(index));
    }
    return tracker.velocity(end);
  }

  // A flick that accelerates like a finger: x = D·(t/T)³, so v(T) = 3D/T, here 4px/ms at release.
  const flick = (t: number) => 200 * (t / 150) ** 3;

  it.each([60, 120, 240])(
    'a flick sampled at %iHz reads within 10%% of its true release velocity',
    rate => {
      expect(sampledVelocity(flick, rate, 150)).toBeGreaterThan(4 * 0.9);
      expect(sampledVelocity(flick, rate, 150)).toBeLessThan(4 * 1.1);
    },
  );

  it('the three rates agree with each other within 10%', () => {
    const readings = [60, 120, 240].map(rate => sampledVelocity(flick, rate, 150));
    expect(Math.max(...readings) / Math.min(...readings)).toBeLessThan(1.1);
  });

  it('a slow drag that ends in a 2px/ms flick reads at least 1.8px/ms', () => {
    // 600ms at 0.1px/ms, then 50ms accelerating linearly to 2px/ms.
    const position = (t: number) =>
      t <= 600 ? 0.1 * t : 60 + 0.1 * (t - 600) + (1.9 / 100) * (t - 600) ** 2;
    expect(sampledVelocity(position, 120, 650)).toBeGreaterThanOrEqual(1.8);
  });

  it('a 50ms rest before lifting reads 0', () => {
    const tracker = createVelocityTracker();
    for (let t = 0; t <= 100; t += 8) tracker.add(t, t * 2);
    expect(tracker.velocity(150)).toBe(0);
  });

  it('samples with a repeated timestamp are dropped', () => {
    const tracker = createVelocityTracker();
    tracker.add(0, 0);
    tracker.add(8, 8);
    tracker.add(8, 500);
    tracker.add(16, 16);
    expect(tracker.velocity(16)).toBeCloseTo(1, 5);
  });

  it('the estimate is clamped to 8px/ms', () => {
    const tracker = createVelocityTracker();
    for (let t = 0; t <= 40; t += 8) tracker.add(t, t * 20);
    expect(tracker.velocity(40)).toBe(8);
  });

  it('two samples fall back to their slope', () => {
    expect(leastSquaresVelocity([0, 10], [0, 5])).toBe(0.5);
  });

  it('three samples that decelerate hard keep the direction of travel', () => {
    expect(leastSquaresVelocity([0, 1.3, 9], [430, 315, 200])).toBeLessThan(0);
  });

  it('a steady 1px/ms drag with ±0.5px of noise reads within 10%', () => {
    const noisy = (t: number) => t + jitter(Math.round(t * 3)) * 2;
    for (const rate of [60, 120, 240]) {
      expect(Math.abs(sampledVelocity(noisy, rate, 400) - 1)).toBeLessThan(0.1);
    }
  });

  it('samples older than the horizon are ignored', () => {
    const tracker = createVelocityTracker();
    for (let t = 0; t <= 400; t += 8) tracker.add(t, t < 200 ? t * 3 : 600 + (t - 200));
    expect(tracker.velocity(400)).toBeCloseTo(1, 5);
  });

  it('reset forgets every sample', () => {
    const tracker = createVelocityTracker();
    for (let t = 0; t <= 40; t += 8) tracker.add(t, t);
    tracker.reset();
    expect(tracker.velocity(40)).toBe(0);
  });
});

describe('rubber band', () => {
  it("matches UIScrollView's curve with c = 0.55 and d = 800", () => {
    expect(rubberBand(100, 800)).toBeCloseTo(51.5, 1);
    expect(rubberBand(200, 800)).toBeCloseTo(96.7, 1);
    expect(rubberBand(400, 800)).toBeCloseTo(172.5, 1);
  });

  it('never reaches the dimension', () => {
    expect(rubberBand(1e9, 800)).toBeLessThan(800);
  });

  it('the inverse returns the travel that shows a given overshoot', () => {
    for (const travel of [1, 50, 300, 2000]) {
      expect(rubberBandInverse(rubberBand(travel, 800), 800)).toBeCloseTo(travel, 6);
    }
  });

  it("the slope is the curve's derivative", () => {
    for (const travel of [0.001, 40, 400]) {
      const numeric = (rubberBand(travel + 0.01, 800) - rubberBand(travel - 0.001, 800)) / 0.011;
      expect(rubberBandSlope(travel, 800)).toBeCloseTo(numeric, 3);
    }
  });
});

describe('projection', () => {
  it('1000pt/s projects 499pt at 0.998 and 99pt at 0.99', () => {
    expect(projectDistance(1, 0.998)).toBeCloseTo(499, 5);
    expect(projectDistance(1, 0.99)).toBeCloseTo(99, 5);
  });

  const base = {
    candidates: [0, 300, 600, 800],
    rate: 0.998,
    minFlingVelocity: 0.3,
    skipSnapPoints: true,
  };

  it('a slow release goes to the nearest candidate', () => {
    expect(chooseSnapTarget({ ...base, extent: 420, velocity: 0.1 })).toBe(1);
    expect(chooseSnapTarget({ ...base, extent: 480, velocity: -0.1 })).toBe(2);
  });

  it('a fling lands on the candidate nearest its projection, passing others', () => {
    expect(chooseSnapTarget({ ...base, extent: 310, velocity: 1 })).toBe(3);
  });

  it('a fling moves at least one candidate in its direction', () => {
    expect(chooseSnapTarget({ ...base, extent: 320, velocity: 0.31, rate: 0.9 })).toBe(2);
  });

  it('without skipping, a fling moves at most one candidate', () => {
    expect(chooseSnapTarget({ ...base, extent: 310, velocity: 2, skipSnapPoints: false })).toBe(2);
  });

  it('a fling down from the smallest candidate projects to dismissal', () => {
    expect(chooseSnapTarget({ ...base, extent: 290, velocity: -0.8 })).toBe(0);
  });
});

describe('sectorOf', () => {
  it('names the wedge a stroke points into, clockwise from the top', () => {
    expect(sectorOf(30, -2, 4)).toBe(1);
    expect(sectorOf(0, -30, 4)).toBe(0);
    expect(sectorOf(0, 30, 4)).toBe(2);
    expect(sectorOf(-30, 0, 4)).toBe(3);
  });

  it('is -1 inside the dead zone or without wedges', () => {
    expect(sectorOf(3, 4, 8)).toBe(-1);
    expect(sectorOf(3, 4, 8, { deadZone: 2 })).not.toBe(-1);
    expect(sectorOf(30, 0, 0)).toBe(-1);
  });
});
