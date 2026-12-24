import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { colorPickerHexInputClasses } from './classes';
import { ColorPickerParts } from './parts';

export type ColorPickerHexInputProps = ComponentProps<typeof ColorPickerParts.HexInput>;

/** The color as hex text; Enter or leaving the field applies it, Escape puts the color back. */
export function ColorPickerHexInput({ className, ...props }: ColorPickerHexInputProps) {
  return (
    <ColorPickerParts.HexInput
      data-testid={useTestId('hex-input')}
      {...props}
      className={cn(colorPickerHexInputClasses, className)}
    />
  );
}
ColorPickerHexInput.displayName = 'ColorPickerHexInput';
