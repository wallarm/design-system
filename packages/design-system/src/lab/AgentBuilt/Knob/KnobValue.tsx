import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { knobValueClasses } from './classes';
import { knobValueText } from './knobPrimitive';
import { KnobParts } from './parts';

export type KnobValueProps = ComponentProps<typeof KnobParts.Value>;

/** The value label in the dial's center; `children` replace the text. */
export function KnobValue({ className, children, ...props }: KnobValueProps) {
  const testId = useTestId('value');
  const text = KnobParts.useRoot(knobValueText);
  return (
    <KnobParts.Value data-testid={testId} {...props} className={cn(knobValueClasses, className)}>
      {children ?? text}
    </KnobParts.Value>
  );
}
KnobValue.displayName = 'KnobValue';
