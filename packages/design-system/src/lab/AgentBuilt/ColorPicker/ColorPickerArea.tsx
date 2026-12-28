import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { colorPickerAreaClasses } from './classes';
import { ColorPickerParts } from './parts';

export type ColorPickerAreaProps = ComponentProps<typeof ColorPickerParts.Area>;

/** The saturation and brightness area; holds a `ColorPickerAreaThumb`. */
export function ColorPickerArea({ className, ...props }: ColorPickerAreaProps) {
  return (
    <ColorPickerParts.Area
      data-testid={useTestId('area')}
      {...props}
      className={cn(colorPickerAreaClasses, className)}
    />
  );
}
ColorPickerArea.displayName = 'ColorPickerArea';
