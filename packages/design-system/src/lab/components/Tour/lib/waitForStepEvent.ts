import { waitForDebouncedEvent } from '../../../../components/Tour/lib/waitForDebouncedEvent';
import type { TourStepEffectArgs, WaitForStepEventOptions } from '../types';
import { waitForEvent } from './waitForEvent';

/** When the target gets focus after `show()` (DS public timing, kept). */
const TARGET_FOCUS_DELAY = 150;

/**
 * A step effect that shows the step, then waits for `event` on the target and calls `next()`.
 * The listener attaches one frame after `show()`; the target gets focus 150 ms after it. The DS
 * focus guard is gone: the tour's one trap per step counts the target as inside (R159).
 * Returns the cleanup for an early leave (Back, dismiss).
 */
export const waitForStepEvent = <T extends HTMLElement = HTMLElement>(
  event: keyof HTMLElementEventMap,
  args: Pick<TourStepEffectArgs, 'show' | 'next'> & { target?: (() => T | null) | undefined },
  options?: WaitForStepEventOptions<T>,
): (() => void) => {
  const disposables: (() => void)[] = [];
  const teardown = () => {
    for (const dispose of disposables.splice(0)) dispose();
  };

  args.show();

  const frame = requestAnimationFrame(() => {
    const [fired, removeListener] = options?.delay
      ? waitForDebouncedEvent(args.target, event, options.delay, options.predicate)
      : waitForEvent(args.target, event, { predicate: options?.predicate });
    disposables.push(removeListener);
    void fired.then(() => {
      teardown();
      args.next();
    });
  });
  disposables.push(() => cancelAnimationFrame(frame));

  const focusTimer = setTimeout(() => args.target?.()?.focus(), TARGET_FOCUS_DELAY);
  disposables.push(() => clearTimeout(focusTimer));

  return teardown;
};
