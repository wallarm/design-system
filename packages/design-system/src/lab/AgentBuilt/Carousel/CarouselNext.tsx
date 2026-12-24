import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { ChevronRight } from '../../../icons';
import { cn } from '../../../recipes';
import { carouselNextClasses } from './classes';
import { CarouselParts } from './parts';

export type CarouselNextProps = ComponentProps<typeof CarouselParts.Next>;

export function CarouselNext({ className, children, ...props }: CarouselNextProps) {
  return (
    <CarouselParts.Next
      aria-label='Next slide'
      data-testid={useTestId('next')}
      {...props}
      className={cn(carouselNextClasses, className)}
    >
      {children ?? <ChevronRight className='rtl:-scale-x-100' />}
    </CarouselParts.Next>
  );
}
