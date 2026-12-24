import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { knobTickClasses } from './classes';
import { KnobParts } from './parts';

export type KnobTickProps = ComponentProps<typeof KnobParts.Tick>;

/** A tick mark at `value` (a number as a string); `data-state="on"` up to the current value. */
export function KnobTick({ className, ...props }: KnobTickProps) {
  const testId = useTestId(`tick-${props.value}`);
  return (
    <KnobParts.Tick data-testid={testId} {...props} className={cn(knobTickClasses, className)} />
  );
}
KnobTick.displayName = 'KnobTick';
