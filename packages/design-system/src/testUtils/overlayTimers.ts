import { afterEach, beforeEach, rs } from '@rstest/core';
import { act } from '@testing-library/react';

export function setupOverlayTimers() {
  beforeEach(() => {
    // jsdom schedules frames through a timer. Keep the delay and frame on one clock,
    // leaving queueMicrotask real for Zag's state transitions.
    rs.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'],
    });
  });

  afterEach(async () => {
    // Flush jsdom's pending rendering work before discarding the fake clock.
    try {
      await act(async () => {
        rs.runOnlyPendingTimers();
      });
    } finally {
      rs.useRealTimers();
    }
  });
}

export async function advance(ms: number) {
  // Zag schedules the delay in a microtask after the event.
  await act(() => Promise.resolve());
  await act(async () => {
    rs.advanceTimersByTime(ms);
  });
}

export const nextFrame = () =>
  act(async () => {
    rs.advanceTimersToNextFrame();
  });
