// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// When toasts close on their own. One countdown per shown toast (the first 3, O6) and one set of
// pause reasons per region, each cleared on its own. Paused time is kept, never reset. Only a
// `timerKey` (type or duration) change restarts a countdown at the full duration (Zag). A loading
// toast, or a time left that is non-finite or above the setTimeout limit, never arms a timeout (R1).
// `hold` is UI SDK c0159a7b's `setHeld`: a toast whose Action is pending stops on its own.

/** @experimental */
export type ToastPauseReason = 'item-hover' | 'focus-in' | 'page-hide';

/**
 * What a countdown needs to know about a toast.
 * @experimental
 */
export interface TimedToast {
  id: string;
  type?: string;
  duration: number;
  timerKey: string;
}

/** Toasts shown at once; later ones wait with their timers stopped. */
const MAX_VISIBLE = 3;
/** `setTimeout` fires at once above this delay. */
const MAX_DELAY = 2 ** 31 - 1;

/**
 * Whether a toast stays until dismissed: Zag's `loading` or `Infinity`, plus any delay setTimeout cannot hold.
 * @experimental
 */
export function toastPersists(toast: { type?: string; duration: number }): boolean {
  return toast.type === 'loading' || !(toast.duration <= MAX_DELAY);
}

interface Countdown {
  key: string;
  type?: string;
  remaining: number;
  /** When the countdown began at its full duration. */
  began: number;
  /** When it last started running, or undefined while it waits. */
  runningSince?: number;
  timer?: ReturnType<typeof setTimeout>;
}

/** @experimental */
export function createToastTimers(
  expire: (id: string) => unknown,
  now = () => Date.now(),
  /** How many toasts run at once (the region's `max`). */
  max = MAX_VISIBLE,
) {
  const countdowns = new Map<string, Countdown>();
  const reasons = new Set<ToastPauseReason>();
  const held = new Set<string>();
  let queue: readonly TimedToast[] = [];

  function stop(countdown: Countdown) {
    if (countdown.runningSince === undefined) return;
    clearTimeout(countdown.timer);
    countdown.remaining -= now() - countdown.runningSince;
    countdown.runningSince = undefined;
    countdown.timer = undefined;
  }

  function start(id: string, countdown: Countdown) {
    if (
      countdown.runningSince !== undefined ||
      toastPersists({ type: countdown.type, duration: countdown.remaining })
    ) {
      return;
    }
    countdown.runningSince = now();
    countdown.timer = setTimeout(
      () => {
        countdown.runningSince = undefined;
        countdown.timer = undefined;
        countdown.remaining = 0;
        expire(id);
      },
      Math.max(0, countdown.remaining),
    );
  }

  function apply() {
    queue.forEach((toast, index) => {
      let countdown = countdowns.get(toast.id);
      if (!countdown || countdown.key !== toast.timerKey) {
        if (countdown) stop(countdown);
        countdown = {
          key: toast.timerKey,
          type: toast.type,
          remaining: toast.duration,
          began: now(),
        };
        countdowns.set(toast.id, countdown);
      }
      // Toasts past the first `max` wait with the time they have left.
      if (reasons.size || index >= max || held.has(toast.id)) stop(countdown);
      else start(toast.id, countdown);
    });
  }

  return {
    /** The whole queue, newest first: the first 3 run, the rest wait, and toasts no longer listed drop their countdown. */
    show(toasts: readonly TimedToast[]) {
      queue = toasts;
      const listed = new Set(toasts.map(toast => toast.id));
      for (const [id, countdown] of countdowns) {
        if (listed.has(id)) continue;
        stop(countdown);
        countdowns.delete(id);
        held.delete(id);
      }
      apply();
    },
    /** Pauses every countdown for a reason, until that reason is cleared. */
    pause(reason: ToastPauseReason) {
      if (reasons.has(reason)) return;
      reasons.add(reason);
      apply();
    },
    /** Clears one reason. Countdowns resume once no reason is left. */
    resume(reason: ToastPauseReason) {
      if (!reasons.delete(reason)) return;
      apply();
    },
    /** Stops one toast's countdown while `on` (a pending Action), keeping the time it has left. */
    hold(id: string, on: boolean) {
      if (held.has(id) === on) return;
      if (on) held.add(id);
      else held.delete(id);
      apply();
    },
    /** The time a toast has left, in ms (0 when it has no countdown), for the progress bar. */
    remaining(id: string): number {
      const countdown = countdowns.get(id);
      if (!countdown) return 0;
      return countdown.runningSince === undefined
        ? countdown.remaining
        : countdown.remaining - (now() - countdown.runningSince);
    },
    /** When the current countdown began at its full duration; a restart moves it (O8). NaN without one. */
    startedAt(id: string): number {
      return countdowns.get(id)?.began ?? Number.NaN;
    },
    /** Stops every countdown, for when the region leaves the page. */
    dispose() {
      for (const countdown of countdowns.values()) stop(countdown);
      countdowns.clear();
    },
  };
}
