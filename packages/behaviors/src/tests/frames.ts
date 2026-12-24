import { rs } from '@rstest/core';
import { act } from '@testing-library/react';

// jsdom 31 runs its rendering update (animation frames, the focus fixup a DOM change asks for) on
// one `setTimeout`, and schedules no other while that one waits. So a frame belongs to the clock
// that was current when it was asked for: a fake clock's timer runs only when the clock moves (and
// never, once the clock is dropped), a real one only as real time passes. These helpers switch
// clocks only when no frame waits, so every frame runs on the clock of its test.

// Enough for a frame and the focus fixups it sets off; more is a loop that never lets go.
const MAX_FRAMES = 10;

const waitFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

// On the fake clock: whether no frame waits. A frame asked for now starts a timer only then.
function idle() {
  const before = rs.getTimerCount();
  const handle = requestAnimationFrame(() => undefined);
  const started = rs.getTimerCount() > before;
  cancelAnimationFrame(handle);
  return started;
}

/** The next animation frame: on the fake clock it steps the clock, else it waits for one. */
export const frame = (): Promise<void> =>
  rs.isFakeTimers()
    ? act(async () => {
        rs.advanceTimersByTime(17);
      })
    : act(waitFrame);

/** Fake `setTimeout`, once no frame waits on the real clock. */
export async function fakeTimers(): Promise<void> {
  if (rs.isFakeTimers()) return;
  for (let i = 0; i < MAX_FRAMES; i++) {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    if (idle()) return;
    rs.useRealTimers();
    await act(waitFrame);
  }
  throw new Error('fakeTimers: a frame asks for the next one, so the real clock never lets go');
}

/** Back to real timers, once no frame waits on the fake clock. */
export async function realTimers(): Promise<void> {
  if (!rs.isFakeTimers()) return;
  for (let i = 0; i < MAX_FRAMES && !idle(); i++) await frame();
  const stuck = !idle();
  rs.useRealTimers();
  if (stuck) {
    throw new Error('realTimers: a frame asks for the next one, so the fake clock never lets go');
  }
}
