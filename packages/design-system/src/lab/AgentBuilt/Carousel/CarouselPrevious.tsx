import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { ChevronLeft } from '../../../icons';
import { cn } from '../../../recipes';
import { carouselPreviousClasses } from './classes';
import { CarouselParts } from './parts';

export type CarouselPreviousProps = ComponentProps<typeof CarouselParts.Previous>;

export function CarouselPrevious({ className, children, ...props }: CarouselPreviousProps) {
  return (
    <CarouselParts.Previous
      aria-label='Previous slide'
      data-testid={useTestId('previous')}
      {...props}
      className={cn(carouselPreviousClasses, className)}
    >
      {children ?? <ChevronLeft className='rtl:-scale-x-100' />}
    </CarouselParts.Previous>
  );
}
