// FeedbackPulseProgress.tsx  — mirrors Toast/ToastProgress, decoupled from the toast DOM scope.
import { type CSSProperties, type FC, useEffect, useRef } from 'react';

import { useSyncRef } from '../../hooks/useSyncRef';
import { cn } from '../../utils/cn';

export interface FeedbackPulseProgressProps {
  duration: number;
  paused?: boolean;
  onComplete: () => void;
  'data-testid'?: string;
}

export const FeedbackPulseProgress: FC<FeedbackPulseProgressProps> = ({
  duration,
  paused = false,
  onComplete,
  'data-testid': testId,
}) => {
  const remainingRef = useRef<number | null>(duration);
  const onCompleteRef = useRef(onComplete);
  useSyncRef(onCompleteRef, onComplete);

  useEffect(() => {
    remainingRef.current = duration;
  }, [duration]);

  // The timer owns completion even when CSS motion is disabled. React only
  // handles pause/resume and duration changes; it does no work on animation frames.
  useEffect(() => {
    if (paused || remainingRef.current === null || !Number.isFinite(duration)) return;
    const started = performance.now();
    const timer = setTimeout(() => {
      remainingRef.current = null;
      onCompleteRef.current();
    }, remainingRef.current);
    return () => {
      clearTimeout(timer);
      if (remainingRef.current !== null) {
        remainingRef.current = Math.max(0, remainingRef.current - (performance.now() - started));
      }
    };
  }, [duration, paused]);

  const variables: CSSProperties & { '--progress-duration': string } = {
    '--progress-duration': `${duration}ms`,
  };

  return (
    <div
      aria-hidden
      data-slot='feedback-pulse-progress'
      data-testid={testId}
      data-paused={paused ? '' : undefined}
      style={variables}
      className={cn('pointer-events-none absolute inset-0 overflow-hidden rounded-12')}
    >
      <div
        key={duration}
        className={cn(
          'h-full origin-left bg-states-primary-default-alt',
          'animate-[ds-timed-progress_var(--progress-duration)_linear_forwards] motion-reduce:animate-none [[data-paused]>&]:[animation-play-state:paused]',
        )}
      />
    </div>
  );
};

FeedbackPulseProgress.displayName = 'FeedbackPulseProgress';
