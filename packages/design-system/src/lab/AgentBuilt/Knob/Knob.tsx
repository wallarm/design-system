import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { knobClasses } from './classes';
import { KnobParts } from './parts';

export type KnobProps = ComponentProps<typeof KnobParts.Root>;

export function Knob({ className, ...props }: KnobProps) {
  return <KnobParts.Root {...props} className={cn(knobClasses, className)} />;
}
Knob.displayName = 'Knob';
