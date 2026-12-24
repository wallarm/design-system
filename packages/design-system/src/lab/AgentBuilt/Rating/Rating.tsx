import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { ratingClasses } from './classes';
import { RatingParts } from './parts';

export type RatingProps = ComponentProps<typeof RatingParts.Root>;

export function Rating({ className, ...props }: RatingProps) {
  return <RatingParts.Root {...props} className={cn(ratingClasses, className)} />;
}
Rating.displayName = 'Rating';
