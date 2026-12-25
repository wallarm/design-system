import { ToastProgress as ToastProgressPart } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';

// DS `ToastProgress`'s bar: the same `ds-timed-progress` scale animation, over the part's
// `--toast-duration` instead of DS's `--progress-duration`, paused on the part's own
// `[data-paused]`. The behaviors part seeks it to the kernel timer: frozen while paused, back to 0
// on a restart (O8).
const BAR_CLASSES =
  'h-full origin-left bg-states-primary-alt-default-alt animate-[ds-timed-progress_var(--toast-duration)_linear_forwards] data-paused:[animation-play-state:paused] motion-reduce:animate-none';

/**
 * DS `ToastProgress` on the behaviors `ToastProgress` part. The part renders only for a toast that
 * closes on its own: a toast that persists keeps DS's empty wrapper (DS's bar never grows there).
 */
export const ToastProgress = () => {
  const testId = useTestId('progress');

  return (
    <div
      aria-hidden
      data-slot='toast-progress'
      data-testid={testId}
      className={cn('pointer-events-none absolute inset-0 overflow-hidden rounded-16')}
    >
      <ToastProgressPart className={cn(BAR_CLASSES)} />
    </div>
  );
};

ToastProgress.displayName = 'ToastProgress';
