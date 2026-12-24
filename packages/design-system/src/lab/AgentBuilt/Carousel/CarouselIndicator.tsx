import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { carouselIndicatorClasses } from './classes';
import { CarouselParts } from './parts';

export type CarouselIndicatorProps = ComponentProps<typeof CarouselParts.Indicator>;

export function CarouselIndicator({ className, ...props }: CarouselIndicatorProps) {
  return (
    <CarouselParts.Indicator
      data-testid={useTestId(`indicator-${props.value}`)}
      {...props}
      className={cn(carouselIndicatorClasses, className)}
    />
  );
}
