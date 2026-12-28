import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { colorPickerSwatchClasses } from './classes';
import { ColorPickerParts } from './parts';

export type ColorPickerSwatchProps = ComponentProps<typeof ColorPickerParts.Swatch>;

/** The color as it is now, alpha included; decorative, since the hex field names it. */
export function ColorPickerSwatch({ className, ...props }: ColorPickerSwatchProps) {
  return (
    <ColorPickerParts.Swatch
      data-testid={useTestId('swatch')}
      {...props}
      className={cn(colorPickerSwatchClasses, className)}
    />
  );
}
ColorPickerSwatch.displayName = 'ColorPickerSwatch';
