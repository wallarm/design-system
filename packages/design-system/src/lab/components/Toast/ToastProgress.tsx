import { ToastProgress as ToastProgressPart } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';

// DS `ToastProgress`'s bar, grown by a CSS animation instead of DS's rAF loop: tw-animate-css's
// `enter` slides the full bar in from the inline start over `--toast-duration` (the clipped wrapper
// makes it the DS width 0 -> 100%, right to left too), linear, paused on `[data-paused]`. The
// behaviors part seeks it to the kernel timer: frozen while paused, back to 0 on a restart (O8).
const BAR_CLASSES =
  'h-full bg-states-primary-alt-default-alt transition-none animate-in slide-in-from-start animation-duration-(--toast-duration) ease-linear fill-mode-forwards data-paused:paused';

/**
 * DS `ToastProgress` on the behaviors `ToastProgress` part. The part renders only for a toast that
 * closes on its own: a toast that persists keeps DS's empty wrapper (DS's bar never grows there).
 */
export const ToastProgress = () => (
  <div className={cn('pointer-events-none absolute inset-0 overflow-hidden rounded-16')}>
    <ToastProgressPart className={cn(BAR_CLASSES)} />
  </div>
);

ToastProgress.displayName = 'ToastProgress';
