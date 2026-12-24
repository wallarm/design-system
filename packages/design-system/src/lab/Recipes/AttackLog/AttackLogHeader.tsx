import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { headerClasses } from './classes';

export type AttackLogHeaderProps = ComponentProps<'div'>;

export function AttackLogHeader({ className, ...props }: AttackLogHeaderProps) {
  const testId = useTestId('header');
  return (
    <div
      data-slot='attack-log-header'
      data-testid={testId}
      {...props}
      className={cn(headerClasses, className)}
    />
  );
}
