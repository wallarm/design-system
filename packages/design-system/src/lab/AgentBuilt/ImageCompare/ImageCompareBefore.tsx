import type { ComponentProps } from 'react';

import { SliderRange } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { imageCompareBeforeClasses } from './classes';

export type ImageCompareBeforeProps = ComponentProps<typeof SliderRange>;

/** The image left of the divider: an `<img>` child, clipped at the value. */
export function ImageCompareBefore({ className, ...props }: ImageCompareBeforeProps) {
  return <SliderRange {...props} className={cn(imageCompareBeforeClasses, className)} />;
}
