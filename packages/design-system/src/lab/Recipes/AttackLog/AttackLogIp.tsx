import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { ipClasses } from './classes';

export type AttackLogIpProps = ComponentProps<'span'>;

export function AttackLogIp({ className, ...props }: AttackLogIpProps) {
  const testId = useTestId('ip');
  return (
    <span
      data-slot='attack-log-ip'
      data-testid={testId}
      {...props}
      className={cn(ipClasses, className)}
    />
  );
}
