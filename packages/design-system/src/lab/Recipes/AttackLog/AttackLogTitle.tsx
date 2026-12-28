import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { titleClasses } from './classes';

export type AttackLogTitleProps = ComponentProps<'span'>;

export function AttackLogTitle({ className, ...props }: AttackLogTitleProps) {
  const testId = useTestId('title');
  return (
    <span
      data-slot='attack-log-title'
      data-testid={testId}
      {...props}
      className={cn(titleClasses, className)}
    />
  );
}
