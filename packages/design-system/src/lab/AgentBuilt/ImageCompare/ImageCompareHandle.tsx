import type { ComponentProps } from 'react';

import { SliderThumb } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { imageCompareHandleClasses } from './classes';

export type ImageCompareHandleProps = Omit<ComponentProps<typeof SliderThumb>, 'index'>;

/** The divider: the focusable `role="slider"`, named with `aria-label`. */
export function ImageCompareHandle({ className, ...props }: ImageCompareHandleProps) {
  return <SliderThumb {...props} index={0} className={cn(imageCompareHandleClasses, className)} />;
}
