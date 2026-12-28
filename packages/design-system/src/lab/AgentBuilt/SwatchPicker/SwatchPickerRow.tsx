import type { ComponentProps } from 'react';

import { useTestId } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { rowClasses } from './classes';
import { SwatchPickerParts } from './parts';

export type SwatchPickerRowProps = ComponentProps<typeof SwatchPickerParts.Row>;

export function SwatchPickerRow({ className, ...props }: SwatchPickerRowProps) {
  const testId = useTestId(`row-${props.value}`);
  return (
    <SwatchPickerParts.Row data-testid={testId} {...props} className={cn(rowClasses, className)} />
  );
}
SwatchPickerRow.displayName = 'SwatchPickerRow';
