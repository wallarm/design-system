import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';

import { createCountdown } from './countdown';

describe('createCountdown', () => {
  beforeEach(() => {
    rs.useFakeTimers();
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  it('ends after its duration, keeping the time it had left across a stop', () => {
    const onEnd = rs.fn();
    const countdown = createCountdown(1000, onEnd);
    expect(countdown.running()).toBe(false);
    countdown.run();
    rs.advanceTimersByTime(400);
    countdown.stop();
    expect(countdown.remaining()).toBe(600);
    rs.advanceTimersByTime(5000);
    expect(onEnd).not.toHaveBeenCalled();
    countdown.run();
    rs.advanceTimersByTime(600);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(countdown.remaining()).toBe(0);
    countdown.run();
    rs.advanceTimersByTime(5000);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('never ends with a duration setTimeout cannot hold', () => {
    const countdown = createCountdown(Number.POSITIVE_INFINITY, rs.fn());
    countdown.run();
    expect(countdown.running()).toBe(false);
  });
});
