import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { timeClasses } from './classes';

export type AttackLogTimeProps = ComponentProps<'span'>;

export function AttackLogTime({ className, ...props }: AttackLogTimeProps) {
  const testId = useTestId('time');
  return (
    <span
      data-slot='attack-log-time'
      data-testid={testId}
      {...props}
      className={cn(timeClasses, className)}
    />
  );
}
