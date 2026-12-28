import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { useAttackLog } from './AttackLogContext';
import { statusClasses } from './classes';

export type AttackLogStatusProps = ComponentProps<'span'>;

/** "Live" while the log follows its end, else "Paused"; children replace the text. */
export function AttackLogStatus({ className, children, ...props }: AttackLogStatusProps) {
  const { following } = useAttackLog('AttackLogStatus');
  const testId = useTestId('status');
  return (
    <span
      data-slot='attack-log-status'
      data-testid={testId}
      {...props}
      className={cn(statusClasses, className)}
    >
      {children ?? (following ? 'Live' : 'Paused')}
    </span>
  );
}
