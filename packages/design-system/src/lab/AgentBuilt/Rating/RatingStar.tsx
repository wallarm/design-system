import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { starClasses, starFillClasses, starGlyphClasses } from './classes';
import { RatingParts } from './parts';

export type RatingStarProps = ComponentProps<typeof RatingParts.Star>;

export function RatingStar({ className, children, ...props }: RatingStarProps) {
  const testId = useTestId(`star-${props.value}`);
  return (
    <RatingParts.Star data-testid={testId} {...props} className={cn(starClasses, className)}>
      {children ?? (
        <span aria-hidden className={starGlyphClasses}>
          ☆<span className={starFillClasses}>★</span>
        </span>
      )}
    </RatingParts.Star>
  );
}
RatingStar.displayName = 'RatingStar';
