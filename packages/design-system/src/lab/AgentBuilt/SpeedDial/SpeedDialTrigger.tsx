import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { Plus } from '../../../icons';
import { cn } from '../../../recipes';
import { speedDialTriggerClasses } from './classes';
import { SpeedDialParts } from './parts';

export type SpeedDialTriggerProps = ComponentProps<typeof SpeedDialParts.Trigger>;

/** The round button. Name it with `aria-label`; its default content is a plus that turns to a cross. */
export function SpeedDialTrigger({ className, children, ...props }: SpeedDialTriggerProps) {
  return (
    <SpeedDialParts.Trigger
      data-testid={useTestId('trigger')}
      {...props}
      className={cn(speedDialTriggerClasses, className)}
    >
      {children ?? <Plus aria-hidden />}
    </SpeedDialParts.Trigger>
  );
}
