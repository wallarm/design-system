import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { speedDialActionsClasses } from './classes';
import { SpeedDialParts } from './parts';

export type SpeedDialActionsProps = ComponentProps<typeof SpeedDialParts.Actions>;

export function SpeedDialActions({ className, ...props }: SpeedDialActionsProps) {
  return (
    <SpeedDialParts.Actions
      data-testid={useTestId('actions')}
      {...props}
      className={cn(speedDialActionsClasses, className)}
    />
  );
}
