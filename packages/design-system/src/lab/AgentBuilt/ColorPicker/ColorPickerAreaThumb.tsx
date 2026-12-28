import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { colorPickerAreaThumbClasses } from './classes';
import { ColorPickerParts } from './parts';

export type ColorPickerAreaThumbProps = ComponentProps<typeof ColorPickerParts.AreaThumb>;

/** The area's thumb: a 2D slider, arrows left and right for saturation, up and down for brightness. */
export function ColorPickerAreaThumb({ className, ...props }: ColorPickerAreaThumbProps) {
  return (
    <ColorPickerParts.AreaThumb
      data-testid={useTestId('area-thumb')}
      {...props}
      className={cn(colorPickerAreaThumbClasses, className)}
    />
  );
}
ColorPickerAreaThumb.displayName = 'ColorPickerAreaThumb';
