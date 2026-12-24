import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { carouselSlideClasses } from './classes';
import { CarouselParts } from './parts';

export type CarouselSlideProps = ComponentProps<typeof CarouselParts.Slide>;

export function CarouselSlide({ className, ...props }: CarouselSlideProps) {
  return (
    <CarouselParts.Slide
      data-testid={useTestId(`slide-${props.value}`)}
      {...props}
      className={cn(carouselSlideClasses, className)}
    />
  );
}
