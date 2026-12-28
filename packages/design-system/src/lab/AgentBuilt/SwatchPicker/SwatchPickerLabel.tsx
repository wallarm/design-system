import type { ComponentProps } from 'react';

import { cn, fieldLabelClasses } from '../../../recipes';
import { SwatchPickerParts } from './parts';

export type SwatchPickerLabelProps = ComponentProps<typeof SwatchPickerParts.Label>;

/** Names the picker, its trigger and its grid. */
export function SwatchPickerLabel({ className, ...props }: SwatchPickerLabelProps) {
  return <SwatchPickerParts.Label {...props} className={cn(fieldLabelClasses, className)} />;
}
SwatchPickerLabel.displayName = 'SwatchPickerLabel';
