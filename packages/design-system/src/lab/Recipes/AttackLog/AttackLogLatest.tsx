import type { ComponentProps, MouseEvent } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { useAttackLog } from './AttackLogContext';
import { latestClasses, latestWrapperClasses } from './classes';

export type AttackLogLatestProps = ComponentProps<'button'>;

/** Returns to the end of the log; shows only while the reader is away from it. */
export function AttackLogLatest({ className, onClick, ...props }: AttackLogLatestProps) {
  const log = useAttackLog('AttackLogLatest');
  const testId = useTestId('latest');
  if (log.following) return null;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    log.scrollToBottom();
    // The button leaves the page, so the log takes its focus.
    log.viewport.current?.focus();
  };

  return (
    <div className={latestWrapperClasses}>
      <button
        type='button'
        data-slot='attack-log-latest'
        data-testid={testId}
        {...props}
        className={cn(latestClasses, className)}
        onClick={handleClick}
      />
    </div>
  );
}
