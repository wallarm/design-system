import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { controlsClasses } from './classes';
import { LightboxParts } from './parts';

export type LightboxControlsProps = ComponentProps<typeof LightboxParts.Controls>;

/** The row under the image that holds the previous and next buttons and the counter. */
export function LightboxControls({ className, ...props }: LightboxControlsProps) {
  return (
    <LightboxParts.Controls
      data-testid={useTestId('controls')}
      {...props}
      className={cn(controlsClasses, className)}
    />
  );
}
LightboxControls.displayName = 'LightboxControls';
