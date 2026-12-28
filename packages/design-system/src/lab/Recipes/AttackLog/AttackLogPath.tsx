import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { pathClasses } from './classes';

export type AttackLogPathProps = ComponentProps<'span'>;

export function AttackLogPath({ className, ...props }: AttackLogPathProps) {
  const testId = useTestId('path');
  return (
    <span
      data-slot='attack-log-path'
      data-testid={testId}
      {...props}
      className={cn(pathClasses, className)}
    />
  );
}
