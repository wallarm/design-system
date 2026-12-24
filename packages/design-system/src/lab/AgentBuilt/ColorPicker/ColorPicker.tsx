import type { ComponentProps } from 'react';

import { cn } from '../../../recipes';
import { colorPickerClasses } from './classes';
import { ColorPickerParts } from './parts';

export type ColorPickerProps = ComponentProps<typeof ColorPickerParts.Root>;

export function ColorPicker({ className, ...props }: ColorPickerProps) {
  return <ColorPickerParts.Root {...props} className={cn(colorPickerClasses, className)} />;
}
ColorPicker.displayName = 'ColorPicker';
