import type { CSSProperties, FC } from 'react';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';

interface ToastProgressProps {
  duration: number;
}

export const ToastProgress: FC<ToastProgressProps> = ({ duration }) => {
  const testId = useTestId('progress');
  // Freeze the full duration: Zag's inherited --duration becomes the remaining
  // time on pause, which would otherwise rescale an already-running animation.
  const variables: CSSProperties & { '--progress-duration': string } = {
    '--progress-duration': `${duration}ms`,
  };

  return (
    <div
      aria-hidden
      data-slot='toast-progress'
      data-testid={testId}
      style={variables}
      className={cn('pointer-events-none absolute inset-0 overflow-hidden rounded-16')}
    >
      <div
        key={duration}
        className={cn(
          'h-full origin-left bg-states-primary-alt-default-alt',
          'animate-[ds-timed-progress_var(--progress-duration)_linear_forwards] group-data-[paused]:[animation-play-state:paused] motion-reduce:animate-none',
          (duration <= 0 || !Number.isFinite(duration)) && 'animate-none',
        )}
      />
    </div>
  );
};

ToastProgress.displayName = 'ToastProgress';
