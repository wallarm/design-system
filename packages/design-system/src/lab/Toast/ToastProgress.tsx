import { useEffect, useRef } from 'react';
import { useToastRegionState } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';

interface ToastProgressProps {
  id: string;
  duration: number;
  /** A closing toast's bar stays where it was. */
  closed: boolean;
}

/**
 * DS `ToastProgress`, driven by the kernel timer: the width is the time spent of the current
 * countdown, so it freezes while paused and restarts with the timer (O8). Written each frame.
 */
export const ToastProgress = ({ id, duration, closed }: ToastProgressProps) => {
  const api = useToastRegionState((_state, regionApi) => regionApi);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar || !api || closed) return;
    let frame = 0;
    const tick = () => {
      const fraction = Math.min(Math.max(1 - api.remaining(id) / duration, 0), 1);
      bar.style.setProperty('width', `${fraction * 100}%`);
      frame = requestAnimationFrame(tick);
    };
    // From the next frame, as DS: the region's timers are armed by then.
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [api, id, duration, closed]);

  return (
    <div className={cn('absolute inset-0 rounded-16 overflow-hidden pointer-events-none')}>
      <div ref={barRef} className='h-full w-0 bg-states-primary-alt-default-alt transition-none' />
    </div>
  );
};

ToastProgress.displayName = 'ToastProgress';
