import type { ComponentProps } from 'react';
import { useTestId } from '@wallarm-org/behaviors/react';
import { Check } from '../../../icons';
import { cn } from '../../../recipes';
import { swatchClasses, swatchFill } from './classes';
import { SwatchPickerParts } from './parts';

export type SwatchPickerSwatchProps = ComponentProps<typeof SwatchPickerParts.Swatch>;

/** One color in the grid; the chosen one shows a check, so it never relies on color alone. */
export function SwatchPickerSwatch({ className, children, ...props }: SwatchPickerSwatchProps) {
  const testId = useTestId(`swatch-${props.value}`);
  return (
    <SwatchPickerParts.Swatch
      data-testid={testId}
      {...props}
      className={cn(swatchFill[props.value], swatchClasses, className)}
    >
      {children ?? <Check aria-hidden />}
    </SwatchPickerParts.Swatch>
  );
}
