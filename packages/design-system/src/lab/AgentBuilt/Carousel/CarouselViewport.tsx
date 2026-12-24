import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { carouselViewportClasses } from './classes';
import { CarouselParts } from './parts';

export type CarouselViewportProps = ComponentProps<typeof CarouselParts.Viewport>;

export function CarouselViewport({ className, ...props }: CarouselViewportProps) {
  return (
    <CarouselParts.Viewport
      data-testid={useTestId('viewport')}
      {...props}
      className={cn(carouselViewportClasses, className)}
    />
  );
}
