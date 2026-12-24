import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { carouselIndicatorsClasses } from './classes';
import { CarouselParts } from './parts';

export type CarouselIndicatorsProps = ComponentProps<typeof CarouselParts.Indicators>;

export function CarouselIndicators({ className, ...props }: CarouselIndicatorsProps) {
  return (
    <CarouselParts.Indicators
      aria-label='Choose a slide'
      data-testid={useTestId('indicators')}
      {...props}
      className={cn(carouselIndicatorsClasses, className)}
    />
  );
}
