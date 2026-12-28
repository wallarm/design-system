import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { knobIndicatorClasses } from './classes';
import { KnobParts } from './parts';

export type KnobIndicatorProps = ComponentProps<typeof KnobParts.Indicator>;

/** The dot that points at the value. */
export function KnobIndicator({ className, ...props }: KnobIndicatorProps) {
  const testId = useTestId('indicator');
  return (
    <KnobParts.Indicator
      data-testid={testId}
      {...props}
      className={cn(knobIndicatorClasses, className)}
    />
  );
}
KnobIndicator.displayName = 'KnobIndicator';
