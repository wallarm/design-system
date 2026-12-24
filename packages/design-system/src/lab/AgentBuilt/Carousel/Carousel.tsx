import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { carouselClasses } from './classes';
import { CarouselParts } from './parts';

export type CarouselProps = ComponentProps<typeof CarouselParts.Root>;

export function Carousel({ className, ...props }: CarouselProps) {
  return <CarouselParts.Root {...props} className={cn(carouselClasses, className)} />;
}
