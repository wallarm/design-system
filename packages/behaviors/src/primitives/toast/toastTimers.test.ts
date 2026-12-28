// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The timer cases of `packages/core/test/toast.test.ts` that apply, plus R158: the overflow guard,
// loading persistence, page-hide, the 3-visible queue (O6) and restarts keyed by type and duration.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';

import { createToastTimers, toastPersists } from './toastTimers';

const toast = (id: string, duration = 4000, type = 'info') => ({
  id,
  type,
  duration,
  timerKey: `${type}|${duration}`,
});

describe('toast timers', () => {
  let expired: string[];
  const expire = (id: string) => expired.push(id);

  beforeEach(() => {
    expired = [];
    rs.useFakeTimers();
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  it('a shown toast expires after its duration', () => {
    const timers = createToastTimers(expire);
    timers.show([toast('a')]);
    rs.advanceTimersByTime(3999);
    expect(expired).toEqual([]);
    rs.advanceTimersByTime(1);
    expect(expired).toEqual(['a']);
  });

  for (const duration of [Infinity, Number.MAX_SAFE_INTEGER, 2 ** 31]) {
    it(`a duration of ${duration} never expires and arms no timeout`, () => {
      const set = rs.spyOn(globalThis, 'setTimeout');
      const timers = createToastTimers(expire);
      timers.show([toast('a', duration)]);
      expect(set).not.toHaveBeenCalled();
      rs.advanceTimersByTime(2 ** 32);
      expect(expired).toEqual([]);
      set.mockRestore();
    });
  }

  it('the largest safe delay still counts down', () => {
    const timers = createToastTimers(expire);
    timers.show([toast('a', 2 ** 31 - 1)]);
    rs.advanceTimersByTime(2 ** 31 - 1);
    expect(expired).toEqual(['a']);
  });

  it('pausing by hover keeps the time left, and resuming continues from it', () => {
    const timers = createToastTimers(expire);
    timers.show([toast('a')]);
    rs.advanceTimersByTime(1000);
    timers.pause('item-hover');
    rs.advanceTimersByTime(10_000);
    expect(timers.remaining('a')).toBe(3000);
    expect(expired).toEqual([]);
    timers.resume('item-hover');
    rs.advanceTimersByTime(2999);
    expect(expired).toEqual([]);
    rs.advanceTimersByTime(1);
    expect(expired).toEqual(['a']);
  });

  it('a hidden page pauses, and reasons hold separately', () => {
    const timers = createToastTimers(expire);
    timers.show([toast('a', 1000)]);
    timers.pause('page-hide');
    timers.pause('focus-in');
    timers.resume('focus-in');
    rs.advanceTimersByTime(5000);
    expect(expired).toEqual([]);
    timers.resume('page-hide');
    rs.advanceTimersByTime(1000);
    expect(expired).toEqual(['a']);
  });

  it('only the first 3 run; a 4th waits until one of them leaves (O6)', () => {
    const timers = createToastTimers(expire);
    const queue = [toast('d', 1000), toast('c', 5000), toast('b', 5000), toast('a', 5000)];
    timers.show(queue);
    rs.advanceTimersByTime(4000);
    expect(expired).toEqual(['d']);
    expect(timers.remaining('a')).toBe(5000);
    timers.show(queue.slice(1));
    rs.advanceTimersByTime(1000);
    expect(expired).toEqual(['d', 'c', 'b']);
    expect(timers.remaining('a')).toBe(4000);
  });

  it('a toast pushed past 3 waits with the time it has left', () => {
    const timers = createToastTimers(expire);
    timers.show([toast('c', 2000), toast('b', 2000), toast('a', 2000)]);
    rs.advanceTimersByTime(500);
    timers.show([toast('d', 9000), toast('c', 2000), toast('b', 2000), toast('a', 2000)]);
    rs.advanceTimersByTime(5000);
    expect(expired).toEqual(['c', 'b']);
    expect(timers.remaining('a')).toBe(1500);
  });

  it('a toast that left the list drops its countdown', () => {
    const timers = createToastTimers(expire);
    timers.show([toast('a', 1000)]);
    timers.show([]);
    rs.advanceTimersByTime(5000);
    expect(expired).toEqual([]);
    expect(timers.remaining('a')).toBe(0);
  });

  it('a new type restarts the countdown at the full duration, a content-only update does not', () => {
    const timers = createToastTimers(expire);
    timers.show([toast('a', 1000)]);
    rs.advanceTimersByTime(900);
    timers.show([toast('a', 1000)]);
    rs.advanceTimersByTime(100);
    expect(expired).toEqual(['a']);

    const again = createToastTimers(expire);
    again.show([toast('b', 1000)]);
    rs.advanceTimersByTime(900);
    const startedBefore = again.startedAt('b');
    again.show([toast('b', 1000, 'success')]);
    expect(again.startedAt('b')).toBeGreaterThan(startedBefore);
    rs.advanceTimersByTime(900);
    expect(expired).toEqual(['a']);
    rs.advanceTimersByTime(100);
    expect(expired).toEqual(['a', 'b']);
  });

  it('a new duration restarts the countdown, Infinity to a number starts counting', () => {
    const timers = createToastTimers(expire);
    timers.show([toast('a', Infinity)]);
    rs.advanceTimersByTime(10_000);
    timers.show([toast('a', 1000)]);
    rs.advanceTimersByTime(1000);
    expect(expired).toEqual(['a']);
  });

  it('a loading toast persists, and its update to success with a finite duration expires', () => {
    const timers = createToastTimers(expire);
    timers.show([toast('a', 5000, 'loading')]);
    rs.advanceTimersByTime(60_000);
    expect(expired).toEqual([]);
    timers.show([toast('a', 5000, 'success')]);
    rs.advanceTimersByTime(5000);
    expect(expired).toEqual(['a']);
  });

  it('remaining runs down while running; startedAt is when the countdown began', () => {
    const timers = createToastTimers(expire, () => Date.now());
    const start = Date.now();
    timers.show([toast('a', 4000)]);
    expect(timers.startedAt('a')).toBe(start);
    rs.advanceTimersByTime(1500);
    expect(timers.remaining('a')).toBe(2500);
    timers.pause('item-hover');
    timers.resume('item-hover');
    expect(timers.startedAt('a')).toBe(start);
  });

  it('dispose stops every countdown', () => {
    const timers = createToastTimers(expire);
    timers.show([toast('a', 1000)]);
    timers.dispose();
    rs.advanceTimersByTime(5000);
    expect(expired).toEqual([]);
  });

  it('persistence is derived from the current type and duration', () => {
    expect(toastPersists({ type: 'loading', duration: 5000 })).toBe(true);
    expect(toastPersists({ type: 'info', duration: Infinity })).toBe(true);
    expect(toastPersists({ type: 'info', duration: Number.MAX_SAFE_INTEGER })).toBe(true);
    expect(toastPersists({ type: 'info', duration: 5000 })).toBe(false);
  });
});
