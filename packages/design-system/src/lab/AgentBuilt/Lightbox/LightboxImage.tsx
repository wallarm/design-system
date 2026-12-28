import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { imageClasses } from './classes';
import { LightboxParts } from './parts';

export type LightboxImageProps = ComponentProps<typeof LightboxParts.Image>;

export function LightboxImage({ className, ...props }: LightboxImageProps) {
  return (
    <LightboxParts.Image
      data-testid={useTestId('image')}
      {...props}
      className={cn(imageClasses, className)}
    />
  );
}
LightboxImage.displayName = 'LightboxImage';
