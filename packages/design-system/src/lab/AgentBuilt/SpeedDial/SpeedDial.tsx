import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { speedDialClasses } from './classes';
import { SpeedDialParts } from './parts';

export type SpeedDialProps = ComponentProps<typeof SpeedDialParts.Root>;

export function SpeedDial({ className, ...props }: SpeedDialProps) {
  return <SpeedDialParts.Root {...props} className={cn(speedDialClasses, className)} />;
}
