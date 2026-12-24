import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { speedDialActionClasses } from './classes';
import { SpeedDialParts } from './parts';

export type SpeedDialActionProps = ComponentProps<typeof SpeedDialParts.Action>;

/** One action. Its visible text names it; pressing it closes the dial. */
export function SpeedDialAction({ className, ...props }: SpeedDialActionProps) {
  return (
    <SpeedDialParts.Action
      data-testid={useTestId(`action-${props.value}`)}
      {...props}
      className={cn(speedDialActionClasses, className)}
    />
  );
}
