import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { lightboxClasses } from './classes';
import { LightboxParts } from './parts';

export type LightboxProps = ComponentProps<typeof LightboxParts.Root>;

export function Lightbox({ className, ...props }: LightboxProps) {
  return <LightboxParts.Root {...props} className={cn(lightboxClasses, className)} />;
}
Lightbox.displayName = 'Lightbox';
