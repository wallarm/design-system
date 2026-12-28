// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// A pausable countdown. The toast's auto-dismiss timer (toast-timers), taken out so any surface
// that closes on its own, like a feedback card, pauses on hover the same way. Framework-free.

/** `setTimeout` fires at once above this delay. */
const MAX_DELAY = 2 ** 31 - 1;

/**
 * A countdown from `createCountdown`.
 * @experimental
 */
export interface Countdown {
  /** Runs it from the time it has left. Does nothing while it runs, after it ended, or when it never ends. */
  run(): void;
  /** Stops it, keeping the time it has left. */
  stop(): void;
  /** Whether it's running now. */
  running(): boolean;
  /** The time it has left, in ms: 0 once it ended. */
  remaining(): number;
}

/**
 * A countdown of `duration` ms that calls `onEnd` once it runs out. It starts stopped: `run()` it,
 * and `stop()` it to pause, like while a pointer rests on a toast. Paused time is kept, never
 * reset. A duration that is not finite, or above what `setTimeout` can hold, never ends.
 * `now` is the clock, for tests.
 * @experimental
 */
export function createCountdown(
  duration: number,
  onEnd: () => void,
  now: () => number = () => Date.now(),
): Countdown {
  let remaining = duration;
  let since: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let ended = false;

  const countdown: Countdown = {
    run() {
      if (since !== undefined || ended || !(remaining <= MAX_DELAY)) return;
      since = now();
      timer = setTimeout(
        () => {
          since = undefined;
          timer = undefined;
          remaining = 0;
          ended = true;
          onEnd();
        },
        Math.max(0, remaining),
      );
    },
    stop() {
      if (since === undefined) return;
      clearTimeout(timer);
      remaining -= now() - since;
      since = undefined;
      timer = undefined;
    },
    running: () => since !== undefined,
    remaining: () => (since === undefined ? remaining : remaining - (now() - since)),
  };
  return countdown;
}
