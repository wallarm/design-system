import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { counterClasses } from './classes';
import { LightboxParts } from './parts';

export type LightboxCounterProps = ComponentProps<typeof LightboxParts.Counter> & {
  /** The text for the open image's place; default `"2 of 5"`. */
  format?: (position: number, total: number) => string;
};

const defaultFormat = (position: number, total: number) => `${position} of ${total}`;

export function LightboxCounter({
  className,
  format = defaultFormat,
  ...props
}: LightboxCounterProps) {
  const at =
    LightboxParts.useRoot(state => state.items.findIndex(item => item.id === state.value)) ?? -1;
  const total = LightboxParts.useRoot(state => state.items.length) ?? 0;
  return (
    <LightboxParts.Counter
      data-testid={useTestId('counter')}
      {...props}
      className={cn(counterClasses, className)}
    >
      {at >= 0 ? format(at + 1, total) : null}
    </LightboxParts.Counter>
  );
}
LightboxCounter.displayName = 'LightboxCounter';
