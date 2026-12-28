import type { ComponentProps } from 'react';

import { SliderTrack } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { imageCompareAfterClasses } from './classes';

export type ImageCompareAfterProps = ComponentProps<typeof SliderTrack>;

/** The image right of the divider: an `<img>` child that sizes the component. */
export function ImageCompareAfter({ className, ...props }: ImageCompareAfterProps) {
  return <SliderTrack {...props} className={cn(imageCompareAfterClasses, className)} />;
}
