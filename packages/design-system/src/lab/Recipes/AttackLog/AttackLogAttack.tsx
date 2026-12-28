import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { type AttackColor, attackClasses } from './classes';

export interface AttackLogAttackProps extends Omit<ComponentProps<'span'>, 'color'> {
  /** The badge color of the attack's type. */
  color: AttackColor;
}

export function AttackLogAttack({ color, className, ...props }: AttackLogAttackProps) {
  const testId = useTestId('attack');
  return (
    <span
      data-slot='attack-log-attack'
      data-testid={testId}
      {...props}
      className={cn(attackClasses(color), className)}
    />
  );
}
