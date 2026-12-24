import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { Play } from '../../../icons';
import { cn } from '../../../recipes';
import { carouselRotationClasses } from './classes';
import { CarouselParts } from './parts';

export type CarouselRotationProps = ComponentProps<typeof CarouselParts.Rotation>;

export function CarouselRotation({ className, children, ...props }: CarouselRotationProps) {
  const stopped = CarouselParts.useRoot(state => state.stopped);
  return (
    <CarouselParts.Rotation
      data-testid={useTestId('rotation')}
      {...props}
      className={cn(carouselRotationClasses, className)}
    >
      {/* DS has no Pause icon. */}
      {children ?? (stopped ? <Play /> : <span aria-hidden='true'>❚❚</span>)}
    </CarouselParts.Rotation>
  );
}
